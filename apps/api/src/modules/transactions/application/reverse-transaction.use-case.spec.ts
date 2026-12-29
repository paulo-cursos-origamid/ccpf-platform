import { ConflictException, NotFoundException } from '@nestjs/common';
import { LedgerEntryType, LedgerReferenceType, Prisma } from '@prisma/client';
import { ReverseTransactionUseCase } from './reverse-transaction.use-case';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

// O mock expõe somente os delegates utilizados pelo caso de uso.
// Cada método é um mock assíncrono para preservar a API do Jest sem usar any.
type MockMethod = jest.Mock<Promise<unknown>, [args?: unknown]>;
type TransactionMock = Record<string, Record<string, MockMethod>>;

function resolvedMock(value: unknown): MockMethod {
  const mock: MockMethod = jest.fn<Promise<unknown>, [args?: unknown]>();
  return mock.mockResolvedValue(value);
}

// Cenários de teste para ReverseTransactionUseCase; cobre comportamentos e exceções relevantes da unidade.
describe('ReverseTransactionUseCase', () => {
  const input = { id: 'transaction-1', tenantId: 'tenant-1', userId: 'user-1' };
  const transaction = {
    id: input.id,
    tenantId: input.tenantId,
    accountId: 'account-1',
    type: 'INCOME',
    amount: new Prisma.Decimal('125.50'),
  };
  const original = {
    id: 'ledger-1',
    tenantId: input.tenantId,
    accountId: 'account-1',
    type: LedgerEntryType.CREDIT,
    amount: new Prisma.Decimal('125.50'),
    reversedAt: null,
  };

  let tx: TransactionMock;
  let prisma: {
    $transaction: jest.Mock<
      Promise<unknown>,
      [(client: TransactionMock) => Promise<unknown>]
    >;
  };
  let useCase: ReverseTransactionUseCase;

  beforeEach(() => {
    tx = {
      transaction: {
        findFirst: resolvedMock(transaction),
        updateMany: resolvedMock({ count: 1 }),
      },
      ledgerEntry: {
        findMany: resolvedMock([original]),
        updateMany: resolvedMock({ count: 1 }),
        create: resolvedMock({ id: 'reversal-1' }),
      },
      recurringBillOccurrence: {
        findFirst: resolvedMock(null),
        updateMany: resolvedMock({ count: 1 }),
      },
      financialObligation: {
        findFirst: resolvedMock(null),
        updateMany: resolvedMock({ count: 1 }),
      },
      financialObligationSettlement: {
        findFirst: resolvedMock(null),
        updateMany: resolvedMock({ count: 1 }),
        findMany: resolvedMock([]),
      },
      vehicleOperation: {
        updateMany: resolvedMock({ count: 1 }),
      },
      installment: {
        findFirst: resolvedMock(null),
        updateMany: resolvedMock({ count: 1 }),
      },
      accountMember: {
        findFirst: resolvedMock({ accountId: 'account-1' }),
      },
      account: {
        findFirst: resolvedMock({ id: 'account-1' }),
        updateMany: resolvedMock({ count: 1 }),
      },
    } satisfies TransactionMock;

    prisma = {
      $transaction: jest.fn(
        (callback: (client: TransactionMock) => Promise<unknown>) =>
          callback(tx),
      ),
    };

    // O mock parcial representa o PrismaService apenas neste teste unitário.
    useCase = new ReverseTransactionUseCase(prisma as unknown as PrismaService);
  });

  it('estorna receita, cria lançamento DEBIT e reduz o saldo', async () => {
    const result = await useCase.execute(input);

    expect(result.transactionId).toBe(transaction.id);
    expect(tx.transaction.findFirst).toHaveBeenCalledWith({
      where: { id: input.id, tenantId: input.tenantId, deletedAt: null },
    });
    const createCall = tx.ledgerEntry.create.mock.calls[0]?.[0];

    expect(createCall).toMatchObject({
      data: {
        tenantId: input.tenantId,
        accountId: original.accountId,
        type: LedgerEntryType.DEBIT,
        amount: original.amount,
        referenceId: original.id,
        referenceType: LedgerReferenceType.REVERSAL,
        reversalOfId: original.id,
      },
    });
    expect(tx.account.updateMany).toHaveBeenCalledWith({
      where: { id: 'account-1', tenantId: input.tenantId },
      data: { balance: { decrement: original.amount } },
    });
    expect(tx.transaction.updateMany).toHaveBeenCalledWith({
      where: { id: transaction.id, tenantId: input.tenantId, deletedAt: null },
      data: { deletedAt: expect.any(Date) as Date },
    });
  });

  it('não encontra transação de outro Espaço', async () => {
    tx.transaction.findFirst.mockResolvedValue(null);
    await expect(useCase.execute(input)).rejects.toThrow(NotFoundException);
    expect(tx.ledgerEntry.create).not.toHaveBeenCalled();
    expect(tx.account.updateMany).not.toHaveBeenCalled();
  });

  it('rejeita lançamento original ausente ou inconsistente', async () => {
    tx.ledgerEntry.findMany.mockResolvedValue([]);
    await expect(useCase.execute(input)).rejects.toThrow(ConflictException);

    tx.ledgerEntry.findMany.mockResolvedValue([
      {
        ...original,
        amount: new Prisma.Decimal('100.00'),
      },
    ]);
    await expect(useCase.execute(input)).rejects.toThrow(ConflictException);
    expect(tx.ledgerEntry.create).not.toHaveBeenCalled();
  });

  it('rejeita transação já estornada', async () => {
    tx.ledgerEntry.findMany.mockResolvedValue([
      { ...original, reversedAt: new Date() },
    ]);
    await expect(useCase.execute(input)).rejects.toThrow(ConflictException);
    expect(tx.ledgerEntry.create).not.toHaveBeenCalled();
  });

  it('rejeita quando o lançamento já foi marcado como estornado', async () => {
    tx.ledgerEntry.updateMany.mockResolvedValue({ count: 0 });
    await expect(useCase.execute(input)).rejects.toThrow(ConflictException);
    expect(tx.ledgerEntry.create).not.toHaveBeenCalled();
    expect(tx.account.updateMany).not.toHaveBeenCalled();
  });

  it('não permite atualizar saldo se a conta não pertence ao Espaço', async () => {
    tx.account.findFirst.mockResolvedValue(null);
    await expect(useCase.execute(input)).rejects.toThrow(NotFoundException);
    expect(tx.account.updateMany).not.toHaveBeenCalled();
  });

  it('reabre a parcela vinculada ao pagamento estornado', async () => {
    tx.installment.findFirst.mockResolvedValue({
      id: 'installment-1',
      tenantId: input.tenantId,
      transactionId: transaction.id,
      status: 'PAID',
    });

    await useCase.execute(input);

    expect(tx.installment.findFirst).toHaveBeenCalledWith({
      where: {
        tenantId: input.tenantId,
        transactionId: transaction.id,
      },
    });

    expect(tx.installment.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'installment-1',
        tenantId: input.tenantId,
        transactionId: transaction.id,
        status: 'PAID',
      },
      data: {
        status: 'PENDING',
        transactionId: null,
        paidAt: null,
      },
    });

    expect(tx.recurringBillOccurrence.updateMany).not.toHaveBeenCalled();
  });

  it('reabre o vencimento recorrente vinculado ao pagamento', async () => {
    tx.recurringBillOccurrence.findFirst.mockResolvedValue({
      id: 'occurrence-1',
      tenantId: input.tenantId,
      transactionId: transaction.id,
      status: 'PAID',
    });

    await useCase.execute(input);

    expect(tx.recurringBillOccurrence.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'occurrence-1',
        tenantId: input.tenantId,
        transactionId: transaction.id,
        status: 'PAID',
      },
      data: {
        status: 'PENDING',
        transactionId: null,
        paidAmount: null,
        paidAt: null,
      },
    });

    expect(tx.installment.updateMany).not.toHaveBeenCalled();
  });

  it('reverte a liquidação e reabre a obrigação recorrente sem pagamentos ativos', async () => {
    tx.recurringBillOccurrence.findFirst.mockResolvedValue({
      id: 'occurrence-1',
      tenantId: input.tenantId,
      transactionId: transaction.id,
      status: 'PAID',
    });
    tx.financialObligation.findFirst.mockResolvedValue({
      id: 'obligation-1',
      amount: new Prisma.Decimal('125.50'),
    });

    await useCase.execute(input);

    expect(tx.financialObligationSettlement.updateMany).toHaveBeenCalledWith({
      where: {
        tenantId: input.tenantId,
        obligationId: 'obligation-1',
        transactionId: transaction.id,
        reversedAt: null,
      },
      data: { reversedAt: expect.any(Date) as Date },
    });

    expect(tx.financialObligation.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'obligation-1',
        tenantId: input.tenantId,
      },
      data: {
        status: 'PENDING',
        settledAt: null,
      },
    });

    expect(tx.recurringBillOccurrence.updateMany).toHaveBeenCalled();
  });

  it('mantém a obrigação parcialmente paga quando existem outras liquidações ativas', async () => {
    tx.recurringBillOccurrence.findFirst.mockResolvedValue({
      id: 'occurrence-1',
      tenantId: input.tenantId,
      transactionId: transaction.id,
      status: 'PAID',
    });
    tx.financialObligation.findFirst.mockResolvedValue({
      id: 'obligation-1',
      amount: new Prisma.Decimal('125.50'),
    });
    tx.financialObligationSettlement.findMany.mockResolvedValue([
      {
        principalAmount: new Prisma.Decimal('25.50'),
        settledAt: new Date('2026-11-20T12:00:00.000Z'),
      },
    ]);

    await useCase.execute(input);

    expect(tx.financialObligation.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'obligation-1',
        tenantId: input.tenantId,
      },
      data: {
        status: 'PARTIALLY_SETTLED',
        settledAt: null,
      },
    });
  });

  it('reabre a obrigação de veículo quando a última liquidação é estornada', async () => {
    tx.financialObligationSettlement.findFirst.mockResolvedValue({
      id: 'vehicle-settlement-1',
      obligation: {
        id: 'vehicle-obligation-1',
        amount: new Prisma.Decimal('125.50'),
        sourceId: 'vehicle-operation-1',
      },
    });

    await useCase.execute(input);

    expect(tx.financialObligationSettlement.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'vehicle-settlement-1',
        tenantId: input.tenantId,
        reversedAt: null,
      },
      data: { reversedAt: expect.any(Date) as Date },
    });
    expect(tx.financialObligationSettlement.findMany).toHaveBeenCalledWith({
      where: {
        tenantId: input.tenantId,
        obligationId: 'vehicle-obligation-1',
        reversedAt: null,
      },
      select: { principalAmount: true, settledAt: true },
      orderBy: { settledAt: 'desc' },
    });
    expect(tx.financialObligation.updateMany).toHaveBeenCalledWith({
      where: { id: 'vehicle-obligation-1', tenantId: input.tenantId },
      data: { status: 'PENDING', settledAt: null },
    });
    expect(tx.vehicleOperation.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'vehicle-operation-1',
        tenantId: input.tenantId,
        financialStatus: { in: ['PENDING', 'PAID'] },
      },
      data: { financialStatus: 'PENDING' },
    });
  });

  it('mantém a operação de veículo pendente quando ainda há liquidação parcial', async () => {
    tx.financialObligationSettlement.findFirst.mockResolvedValue({
      id: 'vehicle-settlement-1',
      obligation: {
        id: 'vehicle-obligation-1',
        amount: new Prisma.Decimal('125.50'),
        sourceId: 'vehicle-operation-1',
      },
    });
    tx.financialObligationSettlement.findMany.mockResolvedValue([
      {
        principalAmount: new Prisma.Decimal('50.00'),
        settledAt: new Date('2026-12-01T12:00:00.000Z'),
      },
    ]);

    await useCase.execute(input);

    expect(tx.financialObligation.updateMany).toHaveBeenCalledWith({
      where: { id: 'vehicle-obligation-1', tenantId: input.tenantId },
      data: { status: 'PARTIALLY_SETTLED', settledAt: null },
    });
    expect(tx.vehicleOperation.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'vehicle-operation-1',
        tenantId: input.tenantId,
        financialStatus: { in: ['PENDING', 'PAID'] },
      },
      data: { financialStatus: 'PENDING' },
    });
  });

  it('mantém a operação de veículo paga quando o principal restante quita a obrigação', async () => {
    tx.financialObligationSettlement.findFirst.mockResolvedValue({
      id: 'vehicle-settlement-1',
      obligation: {
        id: 'vehicle-obligation-1',
        amount: new Prisma.Decimal('125.50'),
        sourceId: 'vehicle-operation-1',
      },
    });
    tx.financialObligationSettlement.findMany.mockResolvedValue([
      {
        principalAmount: new Prisma.Decimal('125.50'),
        settledAt: new Date('2026-12-02T12:00:00.000Z'),
      },
    ]);

    await useCase.execute(input);

    expect(tx.financialObligation.updateMany).toHaveBeenCalledWith({
      where: { id: 'vehicle-obligation-1', tenantId: input.tenantId },
      data: {
        status: 'SETTLED',
        settledAt: new Date('2026-12-02T12:00:00.000Z'),
      },
    });
    expect(tx.vehicleOperation.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'vehicle-operation-1',
        tenantId: input.tenantId,
        financialStatus: { in: ['PENDING', 'PAID'] },
      },
      data: { financialStatus: 'PAID' },
    });
  });

  it('rejeita estorno quando a parcela não pode ser reaberta', async () => {
    tx.installment.findFirst.mockResolvedValue({
      id: 'installment-1',
      tenantId: input.tenantId,
      transactionId: transaction.id,
    });

    tx.installment.updateMany.mockResolvedValue({ count: 0 });

    await expect(useCase.execute(input)).rejects.toThrow(ConflictException);

    expect(tx.installment.updateMany).toHaveBeenCalledTimes(1);
  });

  it('rejeita estorno quando o vencimento não pode ser reaberto', async () => {
    tx.recurringBillOccurrence.findFirst.mockResolvedValue({
      id: 'occurrence-1',
      tenantId: input.tenantId,
      transactionId: transaction.id,
    });

    tx.recurringBillOccurrence.updateMany.mockResolvedValue({
      count: 0,
    });

    await expect(useCase.execute(input)).rejects.toThrow(ConflictException);

    expect(tx.recurringBillOccurrence.updateMany).toHaveBeenCalledTimes(1);
  });

  it('consulta vínculos financeiros somente no Espaço ativo', async () => {
    await useCase.execute(input);

    expect(tx.recurringBillOccurrence.findFirst).toHaveBeenCalledWith({
      where: {
        tenantId: input.tenantId,
        transactionId: transaction.id,
      },
    });

    expect(tx.installment.findFirst).toHaveBeenCalledWith({
      where: {
        tenantId: input.tenantId,
        transactionId: transaction.id,
      },
    });

    expect(tx.recurringBillOccurrence.updateMany).not.toHaveBeenCalled();
    expect(tx.installment.updateMany).not.toHaveBeenCalled();
  });
});
