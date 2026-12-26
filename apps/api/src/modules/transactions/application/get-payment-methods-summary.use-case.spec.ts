import {
  FinancialPaymentMethod,
  Prisma,
  TransactionType,
} from '@prisma/client';

import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { GetPaymentMethodsSummaryUseCase } from './get-payment-methods-summary.use-case';

describe('GetPaymentMethodsSummaryUseCase', () => {
  let useCase: GetPaymentMethodsSummaryUseCase;

  let prisma: {
    transaction: { findMany: jest.Mock };
    financialObligationSettlement: { groupBy: jest.Mock };
    creditCardInstallment: { aggregate: jest.Mock };
  };

  const input = {
    tenantId: 'tenant-1',
    userId: 'user-1',
    month: '2026-11',
  };

  beforeEach(() => {
    prisma = {
      transaction: { findMany: jest.fn().mockResolvedValue([]) },
      financialObligationSettlement: {
        groupBy: jest.fn().mockResolvedValue([]),
      },
      creditCardInstallment: {
        aggregate: jest.fn().mockResolvedValue({
          _sum: { amount: null },
        }),
      },
    };

    useCase = new GetPaymentMethodsSummaryUseCase(
      prisma as unknown as PrismaService,
    );
  });

  it('distribui uma despesa composta entre as formas de pagamento utilizadas', async () => {
    prisma.transaction.findMany.mockResolvedValue([
      {
        amount: new Prisma.Decimal('115.00'),
        paymentMethod: FinancialPaymentMethod.CASH,
        payments: [
          {
            paymentMethod: FinancialPaymentMethod.CASH,
            amount: new Prisma.Decimal('100.00'),
          },
          {
            paymentMethod: FinancialPaymentMethod.PIX,
            amount: new Prisma.Decimal('15.00'),
          },
        ],
      },
    ]);

    const result = await useCase.execute(input);

    expect(result.totalAmount).toBe(115);
    expect(result.methods).toEqual([
      {
        paymentMethod: FinancialPaymentMethod.CASH,
        totalAmount: 100,
        percentage: 86.96,
      },
      {
        paymentMethod: FinancialPaymentMethod.PIX,
        totalAmount: 15,
        percentage: 13.04,
      },
    ]);
  });

  it('usa os campos legados para transações sem detalhamento de pagamentos', async () => {
    prisma.transaction.findMany.mockResolvedValue([
      {
        amount: new Prisma.Decimal('75.50'),
        paymentMethod: FinancialPaymentMethod.PIX,
        payments: [],
      },
    ]);

    const result = await useCase.execute(input);

    expect(result.totalAmount).toBe(75.5);
    expect(result.methods).toEqual([
      {
        paymentMethod: FinancialPaymentMethod.PIX,
        totalAmount: 75.5,
        percentage: 100,
      },
    ]);
  });

  it('soma despesas comuns, liquidações e parcelas de cartão sem duplicar valores', async () => {
    prisma.transaction.findMany.mockResolvedValue([
      {
        amount: new Prisma.Decimal('100.00'),
        paymentMethod: FinancialPaymentMethod.PIX,
        payments: [],
      },
    ]);

    prisma.financialObligationSettlement.groupBy.mockResolvedValue([
      {
        paymentMethod: FinancialPaymentMethod.CASH,
        _sum: { settledAmount: new Prisma.Decimal('50.00') },
      },
    ]);

    prisma.creditCardInstallment.aggregate.mockResolvedValue({
      _sum: { amount: new Prisma.Decimal('150.00') },
    });

    const result = await useCase.execute(input);

    expect(result.totalAmount).toBe(300);
    expect(result.methods).toHaveLength(3);
    expect(result.methods).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          paymentMethod: FinancialPaymentMethod.CREDIT_CARD,
          totalAmount: 150,
          percentage: 50,
        }),
        expect.objectContaining({
          paymentMethod: FinancialPaymentMethod.PIX,
          totalAmount: 100,
          percentage: 33.33,
        }),
        expect.objectContaining({
          paymentMethod: FinancialPaymentMethod.CASH,
          totalAmount: 50,
          percentage: 16.67,
        }),
      ]),
    );
  });

  it('mantém os filtros de competência, usuário, tipo e acesso às contas', async () => {
    await useCase.execute(input);

    expect(prisma.transaction.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          tenantId: input.tenantId,
          userId: input.userId,
          type: TransactionType.EXPENSE,
          deletedAt: null,
          date: {
            gte: new Date('2026-11-01T00:00:00.000Z'),
            lt: new Date('2026-12-01T00:00:00.000Z'),
          },
          financialObligationSettlement: { is: null },
          payments: {
            every: {
              account: {
                accountMembers: {
                  some: { userId: input.userId, status: 'ACTIVE' },
                },
              },
            },
          },
        }),
        include: {
          payments: {
            select: { paymentMethod: true, amount: true },
          },
        },
      }),
    );
  });

  it('preserva os filtros das liquidações de obrigações que não sejam faturas', async () => {
    await useCase.execute(input);

    expect(prisma.financialObligationSettlement.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        by: ['paymentMethod'],
        where: expect.objectContaining({
          tenantId: input.tenantId,
          userId: input.userId,
          obligation: {
            is: {
              type: 'PAYABLE',
              sourceType: { not: 'CREDIT_CARD_INVOICE' },
            },
          },
        }),
      }),
    );
  });

  it('retorna total zero quando não existem despesas no mês', async () => {
    const result = await useCase.execute(input);

    expect(result).toEqual({
      month: '2026-11',
      totalAmount: 0,
      methods: [],
    });
  });

  it('usa o mês atual de São Paulo quando o mês não é informado', async () => {
    const result = await useCase.execute({
      tenantId: input.tenantId,
      userId: input.userId,
    });

    expect(result.month).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
    expect(prisma.transaction.findMany).toHaveBeenCalled();
  });
});
