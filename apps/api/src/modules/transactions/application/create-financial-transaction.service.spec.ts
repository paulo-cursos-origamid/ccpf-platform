import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  FinancialPaymentMethod,
  LedgerEntryType,
  LedgerReferenceType,
  Prisma,
  TransactionType,
} from '@prisma/client';
import { CreateFinancialTransactionService } from './create-financial-transaction.service';

describe('CreateFinancialTransactionService', () => {
  let service: CreateFinancialTransactionService;
  let tx: any;

  const input = {
    tenantId: 'tenant-1',
    userId: 'user-1',
    accountId: 'account-1',
    categoryId: 'category-1',
    title: '  Despesa de teste  ',
    amount: new Prisma.Decimal('125.50'),
    type: TransactionType.EXPENSE,
    paymentMethod: FinancialPaymentMethod.PIX,
    date: new Date('2026-12-16T12:00:00.000Z'),
    description: '  Descrição  ',
  };

  beforeEach(() => {
    tx = {
      account: {
        findFirst: jest.fn().mockResolvedValue({ id: 'account-1' }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      accountMember: {
        findFirst: jest.fn().mockResolvedValue({ id: 'membership-1' }),
      },
      category: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'category-1',
          type: TransactionType.EXPENSE,
        }),
      },
      subCategory: {
        findFirst: jest.fn().mockResolvedValue({ id: 'subcategory-1' }),
      },
      transaction: {
        create: jest.fn().mockResolvedValue({ id: 'transaction-1' }),
      },
      transactionPayment: {
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      ledgerEntry: {
        create: jest.fn().mockResolvedValue({ id: 'ledger-1' }),
      },
    };

    service = new CreateFinancialTransactionService();
  });

  it('cria a transação, o débito contábil e atualiza o saldo', async () => {
    const result = await service.execute(tx, input);

    expect(result).toEqual({ id: 'transaction-1' });
    expect(tx.transaction.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        title: 'Despesa de teste',
        description: 'Descrição',
        amount: input.amount,
        type: TransactionType.EXPENSE,
      }),
    });

    expect(tx.ledgerEntry.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        type: LedgerEntryType.DEBIT,
        referenceId: 'transaction-1',
        referenceType: LedgerReferenceType.TRANSACTION,
      }),
    });

    expect(tx.account.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'account-1',
        tenantId: 'tenant-1',
        archivedAt: null,
        status: 'ACTIVE',
      },
      data: { balance: { decrement: input.amount } }
    });
  });

  it('registra crédito e incrementa o saldo para receitas', async () => {
    tx.category.findFirst.mockResolvedValue({
      id: 'category-1',
      type: TransactionType.INCOME,
    });

    await service.execute(tx, {
      ...input,
      type: TransactionType.INCOME,
    });

    expect(tx.ledgerEntry.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        type: LedgerEntryType.CREDIT,
      }),
    });

    expect(tx.account.updateMany).toHaveBeenCalledWith({
      where: expect.any(Object),
      data: { balance: { increment: input.amount } },
    });
  });

  it('rejeita pagamento com cartão de crédito', async () => {
    await expect(
      service.execute(tx, {
        ...input,
        paymentMethod: FinancialPaymentMethod.CREDIT_CARD,
      }),
    ).rejects.toThrow(BadRequestException);

    expect(tx.transaction.create).not.toHaveBeenCalled();
  });

  it('rejeita valor inválido', async () => {
    await expect(
      service.execute(tx, {
        ...input,
        amount: new Prisma.Decimal('0'),
      }),
    ).rejects.toThrow(BadRequestException);

    expect(tx.transaction.create).not.toHaveBeenCalled();
  });

  it('rejeita conta inexistente ou de outro Espaço', async () => {
    tx.account.findFirst.mockResolvedValue(null);

    await expect(service.execute(tx, input)).rejects.toThrow(NotFoundException);

    expect(tx.accountMember.findFirst).not.toHaveBeenCalled();
    expect(tx.transaction.create).not.toHaveBeenCalled();
  });

  it('rejeita usuário sem vínculo ativo com a conta', async () => {
    tx.accountMember.findFirst.mockResolvedValue(null);

    await expect(service.execute(tx, input)).rejects.toThrow(
      ForbiddenException,
    );

    expect(tx.transaction.create).not.toHaveBeenCalled();
  });

  it('rejeita categoria inexistente', async () => {
    tx.category.findFirst.mockResolvedValue(null);

    await expect(service.execute(tx, input)).rejects.toThrow(NotFoundException);

    expect(tx.transaction.create).not.toHaveBeenCalled();
  });

  it('rejeita categoria de tipo diferente', async () => {
    await expect(
      service.execute(tx, {
        ...input,
        type: TransactionType.INCOME,
      }),
    ).rejects.toThrow(BadRequestException);

    expect(tx.transaction.create).not.toHaveBeenCalled();
  });

  it('rejeita subcategoria que não pertence à categoria', async () => {
    tx.subCategory.findFirst.mockResolvedValue(null);

    await expect(
      service.execute(tx, {
        ...input,
        subCategoryId: 'subcategory-invalid',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(tx.transaction.create).not.toHaveBeenCalled();
  });

  it('não atualiza o saldo quando o lançamento contábil falha', async () => {
    tx.ledgerEntry.create.mockRejectedValue(
      new Error('Falha ao gravar lançamento'),
    );

    await expect(service.execute(tx, input)).rejects.toThrow(
      'Falha ao gravar lançamento',
    );

    expect(tx.account.updateMany).not.toHaveBeenCalled();
  });

  it('distribui uma única despesa entre duas contas', async () => {
    tx.account.findFirst.mockImplementation(async ({ where }: any) => ({
      id: where.id,
    }));
    tx.accountMember.findFirst.mockResolvedValue({ id: 'membership-1' });

    const payments = [
      {
        accountId: 'account-1',
        paymentMethod: FinancialPaymentMethod.CASH,
        amount: new Prisma.Decimal('70.00'),
      },
      {
        accountId: 'account-2',
        paymentMethod: FinancialPaymentMethod.PIX,
        amount: new Prisma.Decimal('55.50'),
      },
    ];

    const result = await service.execute(tx, {
      ...input,
      payments,
    });

    expect(result).toEqual({ id: 'transaction-1' });
    expect(tx.transaction.create).toHaveBeenCalledTimes(1);
    expect(tx.transaction.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        accountId: 'account-1',
        amount: input.amount,
      }),
    });

    expect(tx.transactionPayment.createMany).toHaveBeenCalledWith({
      data: payments.map((payment) => ({
        tenantId: 'tenant-1',
        transactionId: 'transaction-1',
        ...payment,
      })),
    });

    expect(tx.ledgerEntry.create).toHaveBeenCalledTimes(2);
    expect(tx.ledgerEntry.create).toHaveBeenNthCalledWith(1, {
      data: expect.objectContaining({
        accountId: 'account-1',
        amount: new Prisma.Decimal('70.00'),
        type: LedgerEntryType.DEBIT,
      }),
    });
    expect(tx.ledgerEntry.create).toHaveBeenNthCalledWith(2, {
      data: expect.objectContaining({
        accountId: 'account-2',
        amount: new Prisma.Decimal('55.50'),
        type: LedgerEntryType.DEBIT,
      }),
    });

    expect(tx.account.updateMany).toHaveBeenCalledTimes(2);
    expect(tx.account.updateMany).toHaveBeenNthCalledWith(1, {
      where: {
        id: 'account-1',
        tenantId: 'tenant-1',
        archivedAt: null,
        status: 'ACTIVE',
      },
      data: { balance: { decrement: new Prisma.Decimal('70.00') } },
    });
    expect(tx.account.updateMany).toHaveBeenNthCalledWith(2, {
      where: {
        id: 'account-2',
        tenantId: 'tenant-1',
        archivedAt: null,
        status: 'ACTIVE',
      },
      data: { balance: { decrement: new Prisma.Decimal('55.50') } },
    });
  });

  it('agrupa pagamentos da mesma conta em um único lançamento', async () => {
    const payments = [
      {
        accountId: 'account-1',
        paymentMethod: FinancialPaymentMethod.CASH,
        amount: new Prisma.Decimal('40.00'),
      },
      {
        accountId: 'account-1',
        paymentMethod: FinancialPaymentMethod.PIX,
        amount: new Prisma.Decimal('85.50'),
      },
    ];

    await service.execute(tx, {
      ...input,
      payments,
    });

    expect(tx.account.findFirst).toHaveBeenCalledTimes(1);
    expect(tx.accountMember.findFirst).toHaveBeenCalledTimes(1);
    expect(tx.transaction.create).toHaveBeenCalledTimes(1);
    expect(tx.transactionPayment.createMany).toHaveBeenCalledTimes(1);
    expect(tx.ledgerEntry.create).toHaveBeenCalledTimes(1);
    expect(tx.ledgerEntry.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        accountId: 'account-1',
        amount: input.amount,
        type: LedgerEntryType.DEBIT,
      }),
    });
    expect(tx.account.updateMany).toHaveBeenCalledTimes(1);
    expect(tx.account.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'account-1',
        tenantId: 'tenant-1',
        archivedAt: null,
        status: 'ACTIVE',
      },
      data: { balance: { decrement: input.amount } },
    });
  });

  it('rejeita rateio cuja soma difere do valor da despesa', async () => {
    await expect(
      service.execute(tx, {
        ...input,
        payments: [
          {
            accountId: 'account-1',
            paymentMethod: FinancialPaymentMethod.CASH,
            amount: new Prisma.Decimal('50.00'),
          },
          {
            accountId: 'account-1',
            paymentMethod: FinancialPaymentMethod.PIX,
            amount: new Prisma.Decimal('50.00'),
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(tx.transaction.create).not.toHaveBeenCalled();
    expect(tx.transactionPayment.createMany).not.toHaveBeenCalled();
    expect(tx.ledgerEntry.create).not.toHaveBeenCalled();
    expect(tx.account.updateMany).not.toHaveBeenCalled();
  });

  it('rejeita rateio com apenas um pagamento', async () => {
    await expect(
      service.execute(tx, {
        ...input,
        payments: [
          {
            accountId: 'account-1',
            paymentMethod: FinancialPaymentMethod.PIX,
            amount: input.amount,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(tx.transaction.create).not.toHaveBeenCalled();
  });

  it('rejeita pagamento dividido para receita', async () => {
    await expect(
      service.execute(tx, {
        ...input,
        type: TransactionType.INCOME,
        payments: [
          {
            accountId: 'account-1',
            paymentMethod: FinancialPaymentMethod.PIX,
            amount: new Prisma.Decimal('60.00'),
          },
          {
            accountId: 'account-1',
            paymentMethod: FinancialPaymentMethod.CASH,
            amount: new Prisma.Decimal('65.50'),
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(tx.transaction.create).not.toHaveBeenCalled();
  });

  it('rejeita atualização de saldo quando a conta deixa de estar disponível', async () => {
    tx.account.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.execute(tx, input)).rejects.toThrow(NotFoundException);
  });
});
