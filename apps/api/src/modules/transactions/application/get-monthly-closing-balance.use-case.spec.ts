import { LedgerEntryType, Prisma } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { GetMonthlyClosingBalanceUseCase } from './get-monthly-closing-balance.use-case';

// Cenários de teste para GetMonthlyClosingBalanceUseCase; cobre comportamentos e exceções relevantes da unidade.
describe('GetMonthlyClosingBalanceUseCase', () => {
  let useCase: GetMonthlyClosingBalanceUseCase;
  let groupBy: jest.Mock;

  const input = {
    tenantId: 'tenant-1',
    userId: 'user-1',
    month: '2026-11',
  };

  beforeEach(() => {
    groupBy = jest.fn().mockResolvedValue([]);

    useCase = new GetMonthlyClosingBalanceUseCase({
      ledgerEntry: { groupBy },
    } as unknown as PrismaService);
  });

  it('calcula o saldo com créditos e débitos até o fechamento do mês', async () => {
    groupBy.mockResolvedValue([
      {
        type: LedgerEntryType.CREDIT,
        _sum: { amount: new Prisma.Decimal('1500.00') },
      },
      {
        type: LedgerEntryType.DEBIT,
        _sum: { amount: new Prisma.Decimal('275.50') },
      },
    ]);

    await expect(useCase.execute(input)).resolves.toEqual({
      month: '2026-11',
      currency: 'BRL',
      closingBalance: 1224.5,
    });
  });

  it('usa o início do mês seguinte como limite exclusivo', async () => {
    await useCase.execute(input);

    expect(groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          tenantId: input.tenantId,
          userId: input.userId,
          effectiveAt: { lt: new Date('2026-12-01T00:00:00.000Z') },
        }),
      }),
    );
  });

  it('considera somente contas BRL com vínculo ativo', async () => {
    await useCase.execute(input);

    expect(groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          account: {
            is: {
              currency: 'BRL',
              accountMembers: {
                some: {
                  userId: input.userId,
                  status: 'ACTIVE',
                },
              },
            },
          },
        }),
      }),
    );
  });

  it('não exclui lançamentos originais posteriormente estornados', async () => {
    await useCase.execute(input);

    const where = groupBy.mock.calls[0][0].where;

    expect(where).not.toHaveProperty('reversedAt');
  });

  it('retorna saldo zero quando não existem lançamentos', async () => {
    await expect(useCase.execute(input)).resolves.toEqual({
      month: '2026-11',
      currency: 'BRL',
      closingBalance: 0,
    });
  });
});
