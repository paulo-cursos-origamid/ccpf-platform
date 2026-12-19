import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  FinancialPaymentMethod,
  LedgerEntryType,
  VehicleFuelType,
  LedgerReferenceType,
  TransactionType,
  VehicleOperationStatus,
} from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateFinancialTransactionService } from '../../../transactions/application/create-financial-transaction.service';
import { CreateVehicleOperationUseCase } from './create-vehicle-operation.use-case';

// Exercita as regras operacionais e a integração financeira dentro da transação serializável.
describe('CreateVehicleOperationUseCase', () => {
  let prisma: any;
  let tx: any;
  let useCase: CreateVehicleOperationUseCase;
  let createCreditCardPurchase: { execute: jest.Mock };

  const vehicle = {
    id: 'vehicle-1',
    currentOdometer: 10000,
    fuelType: VehicleFuelType.FLEX,
  };

  const category = { id: 'category-1', type: TransactionType.EXPENSE };
  const account = { id: 'account-1' };
  const operation = { id: 'operation-1', vehicleId: 'vehicle-1' };

  const baseDto = () => ({
    vehicleId: 'vehicle-1',
    type: 'FUELING',
    fuelType: VehicleFuelType.GASOLINE,
    title: 'Abastecimento',
    date: '2026-12-09T12:00:00.000Z',
    liters: 40,
    amount: 200,
    categoryId: 'category-1',
  });

  beforeEach(() => {
    tx = {
      vehicle: {
        findFirst: jest.fn().mockResolvedValue(vehicle),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      category: {
        findFirst: jest.fn().mockResolvedValue(category),
      },
      subCategory: {
        findFirst: jest.fn().mockResolvedValue({ id: 'subcategory-1' }),
      },
      account: {
        findFirst: jest.fn().mockResolvedValue(account),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      accountMember: {
        findFirst: jest.fn().mockResolvedValue({ accountId: 'account-1' }),
      },
      transaction: {
        create: jest.fn().mockResolvedValue({ id: 'transaction-1' }),
      },
      ledgerEntry: {
        create: jest.fn().mockResolvedValue({ id: 'ledger-1' }),
      },
      vehicleOperation: {
        create: jest.fn().mockResolvedValue(operation),
      },
      financialObligation: {
        create: jest.fn().mockResolvedValue({ id: 'obligation-1' }),
      },
    };

    prisma = {
      $transaction: jest.fn(async (callback) => callback(tx)),
    };

    createCreditCardPurchase = {
      execute: jest.fn().mockResolvedValue({ id: 'purchase-1' }),
    };

    useCase = new CreateVehicleOperationUseCase(
      prisma as PrismaService,
      new CreateFinancialTransactionService(),
      createCreditCardPurchase as any,
    );
  });

  it('registra abastecimento no cartão e integra as parcelas sem duplicar a despesa', async () => {
    const dto = {
      ...baseDto(),
      paymentMethod: FinancialPaymentMethod.CREDIT_CARD,
      creditCardId: 'card-1',
      installmentCount: 3,
    };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(createCreditCardPurchase.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: 'tenant-1',
        userId: 'user-1',
        creditCardId: 'card-1',
        categoryId: 'category-1',
        title: 'Abastecimento',
        totalAmount: '200.00',
        installmentCount: 3,
      }),
      undefined,
      tx,
    );

    expect(tx.vehicleOperation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        creditCardPurchaseId: 'purchase-1',
        financialStatus: 'PAID',
        transactionId: null,
      }),
    });

    expect(tx.financialObligation.create).not.toHaveBeenCalled();
    expect(tx.transaction.create).not.toHaveBeenCalled();
    expect(tx.ledgerEntry.create).not.toHaveBeenCalled();
    expect(tx.account.updateMany).not.toHaveBeenCalled();
  });

  it('exige conta e forma de pagamento em conjunto', async () => {
    const dto = { ...baseDto(), accountId: 'account-1' };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow(
      'Para pagar a operação no cadastro, informe a conta e a forma de pagamento.',
    );

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('exige litros ou valor para abastecimento', async () => {
    const dto = {
      vehicleId: 'vehicle-1',
      type: 'FUELING',
      title: 'Abastecimento',
      date: '2026-12-09T12:00:00.000Z',
    };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow('Informe os litros abastecidos ou o valor total.');
  });

  it('exige combustível em todo abastecimento', async () => {
    const dto = { ...baseDto(), fuelType: undefined };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow('Informe o combustível utilizado no abastecimento.');

    expect(tx.vehicleOperation.create).not.toHaveBeenCalled();
  });

  it('aceita etanol em veículo FLEX e persiste o combustível efetivo', async () => {
    const dto = { ...baseDto(), fuelType: VehicleFuelType.ETHANOL };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.vehicleOperation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ fuelType: VehicleFuelType.ETHANOL }),
    });
  });

  it('rejeita combustível incompatível com o veículo', async () => {
    tx.vehicle.findFirst.mockResolvedValue({
      ...vehicle,
      fuelType: VehicleFuelType.GASOLINE,
    });
    const dto = { ...baseDto(), fuelType: VehicleFuelType.ETHANOL };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow(
      'O combustível informado não é compatível com o tipo de combustível do veículo.',
    );

    expect(tx.vehicleOperation.create).not.toHaveBeenCalled();
  });

  it('salva null para operações que não são abastecimentos', async () => {
    const dto = {
      ...baseDto(),
      type: 'OTHER',
      fuelType: undefined,
      amount: undefined,
      liters: undefined,
      categoryId: undefined,
    };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.vehicleOperation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ fuelType: null }),
    });
  });

  it('exige categoria específica para manutenção', async () => {
    const dto = {
      vehicleId: 'vehicle-1',
      type: 'MAINTENANCE',
      title: 'Revisão',
      date: '2026-12-09T12:00:00.000Z',
    };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow('Informe a categoria da manutenção.');
  });

  it('exige categoria específica para despesa', async () => {
    const dto = {
      vehicleId: 'vehicle-1',
      type: 'EXPENSE',
      title: 'Pedágio',
      date: '2026-12-09T12:00:00.000Z',
    };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow('Informe a categoria da despesa.');
  });

  it('não permite registrar operação em veículo de outro Espaço ou inativo', async () => {
    tx.vehicle.findFirst.mockResolvedValue(null);

    await expect(
      useCase.execute('tenant-1', 'user-1', baseDto() as any),
    ).rejects.toThrow(NotFoundException);

    expect(tx.vehicle.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'vehicle-1',
        tenantId: 'tenant-1',
        deletedAt: null,
        active: true,
      },
    });
  });

  it('rejeita categoria que não pertence ao domínio Veículos', async () => {
    tx.category.findFirst.mockResolvedValue(null);

    await expect(
      useCase.execute('tenant-1', 'user-1', baseDto() as any),
    ).rejects.toThrow(
      'Selecione uma categoria de despesas vinculada ao domínio Veículos.',
    );

    expect(tx.category.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'category-1',
        tenantId: 'tenant-1',
        deletedAt: null,
        type: TransactionType.EXPENSE,
        OR: [
          { isVehicleCategory: true },
          { domains: { some: { domain: 'VEHICLES' } } },
        ],
      },
      select: { id: true },
    });
  });

  it('registra despesa pendente como obrigação sem alterar saldo ou ledger', async () => {
    const dto = baseDto();

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.vehicleOperation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tenantId: 'tenant-1',
        userId: 'user-1',
        vehicleId: 'vehicle-1',
        financialStatus: 'PENDING',
        transactionId: null,
      }),
    });

    expect(tx.financialObligation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tenantId: 'tenant-1',
        userId: 'user-1',
        accountId: null,
        categoryId: 'category-1',
        sourceType: 'VEHICLE_OPERATION',
        sourceId: 'operation-1',
        type: 'PAYABLE',
        status: 'PENDING',
      }),
    });

    expect(tx.transaction.create).not.toHaveBeenCalled();
    expect(tx.ledgerEntry.create).not.toHaveBeenCalled();
    expect(tx.account.updateMany).not.toHaveBeenCalled();
  });

  it('lança despesa paga no financeiro compartilhado e atualiza o saldo', async () => {
    const dto = {
      ...baseDto(),
      accountId: 'account-1',
      paymentMethod: FinancialPaymentMethod.PIX,
    };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.transaction.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tenantId: 'tenant-1',
        userId: 'user-1',
        accountId: 'account-1',
        categoryId: 'category-1',
        type: TransactionType.EXPENSE,
        paymentMethod: FinancialPaymentMethod.PIX,
      }),
    });

    expect(tx.ledgerEntry.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tenantId: 'tenant-1',
        userId: 'user-1',
        accountId: 'account-1',
        type: LedgerEntryType.DEBIT,
        referenceId: 'transaction-1',
        referenceType: LedgerReferenceType.TRANSACTION,
        description: 'Abastecimento',
      }),
    });

    expect(tx.account.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'account-1',
        tenantId: 'tenant-1',
        archivedAt: null,
      },
      data: { balance: { decrement: expect.anything() } },
    });

    expect(tx.vehicleOperation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        financialStatus: 'PAID',
        transactionId: 'transaction-1',
      }),
    });

    expect(tx.financialObligation.create).not.toHaveBeenCalled();
  });

  it('bloqueia pagamento quando o usuário não tem acesso ativo à conta', async () => {
    tx.accountMember.findFirst.mockResolvedValue(null);

    const dto = {
      ...baseDto(),
      accountId: 'account-1',
      paymentMethod: FinancialPaymentMethod.PIX,
    };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow(ForbiddenException);

    expect(tx.transaction.create).not.toHaveBeenCalled();
    expect(tx.ledgerEntry.create).not.toHaveBeenCalled();
  });

  it('não permite gerar obrigação para operação cancelada', async () => {
    const dto = {
      ...baseDto(),
      status: VehicleOperationStatus.CANCELED,
    };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow(
      'Uma operação cancelada não pode gerar uma obrigação financeira.',
    );

    expect(tx.vehicleOperation.create).not.toHaveBeenCalled();
    expect(tx.financialObligation.create).not.toHaveBeenCalled();
  });

  it('avança o hodômetro sem permitir regressão em registros retroativos', async () => {
    const dto = { ...baseDto(), odometer: 12000 };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.vehicle.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'vehicle-1',
        tenantId: 'tenant-1',
        currentOdometer: { lte: 12000 },
      },
      data: { currentOdometer: 12000 },
    });
  });

  it('não atualiza o hodômetro quando a leitura é inferior à atual', async () => {
    const dto = { ...baseDto(), odometer: 9000 };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.vehicle.updateMany).not.toHaveBeenCalled();
  });
});
