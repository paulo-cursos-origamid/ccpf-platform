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
      vehicleMaintenancePlan: {
        create: jest.fn().mockResolvedValue({ id: 'auto-plan-1' }),
        findFirst: jest.fn().mockResolvedValue({ id: 'plan-1' }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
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

  it('persiste serviços e peças dentro da mesma operação de manutenção', async () => {
    const dto = {
      ...baseDto(),
      type: 'MAINTENANCE',
      amount: undefined,
      maintenanceType: undefined,
      partsCost: undefined,
      laborCost: undefined,
      nextMaintenanceDate: undefined,
      nextMaintenanceOdometer: undefined,
      categoryId: 'category-1',
      maintenanceItems: [
        {
          maintenanceType: 'OIL_CHANGE',
          title: 'Troca de óleo',
          laborCost: 100,
          nextMaintenanceOdometer: 50000,
          laborWarrantyUntil: '2027-06-30T00:00:00.000Z',
          laborWarrantyTerms: 'Garantia da mão de obra',
          parts: [
            {
              name: 'Óleo 5W30',
              manufacturer: 'Fabricante A',
              quantity: 4,
              unitCost: 50,
              warrantyUntilOdometer: 60000,
            },
            {
              name: 'Filtro de óleo',
              quantity: 1,
              unitCost: 100,
            },
          ],
        },
      ],
    };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.vehicleOperation.create).toHaveBeenCalledTimes(1);
    const operationData = tx.vehicleOperation.create.mock.calls[0][0].data;

    expect(operationData.amount.toString()).toBe('400');
    expect(operationData.partsCost.toString()).toBe('300');
    expect(operationData.laborCost.toString()).toBe('100');
    expect(operationData.maintenanceType).toBe('OIL_CHANGE');
    expect(operationData.nextMaintenanceOdometer).toBe(50000);

    const persistedItem = operationData.maintenanceItems.create[0];

    expect(persistedItem.tenant).toEqual({
      connect: { id: 'tenant-1' },
    });
    expect(persistedItem.laborCost.toString()).toBe('100');
    expect(persistedItem.parts.create).toHaveLength(2);

    expect(persistedItem.parts.create[0].tenant).toEqual({
      connect: { id: 'tenant-1' },
    });
    expect(persistedItem.parts.create[0].quantity.toString()).toBe('4');
    expect(persistedItem.parts.create[0].unitCost.toString()).toBe('50');

    expect(persistedItem.parts.create[1].tenant).toEqual({
      connect: { id: 'tenant-1' },
    });

    expect(tx.financialObligation.create).toHaveBeenCalledTimes(1);
    expect(
      tx.financialObligation.create.mock.calls[0][0].data.amount.toString(),
    ).toBe('400');
    expect(tx.transaction.create).not.toHaveBeenCalled();
    expect(createCreditCardPurchase.execute).not.toHaveBeenCalled();
  });

  it('rejeita valor total diferente da soma dos serviços e peças', async () => {
    const dto = {
      ...baseDto(),
      type: 'MAINTENANCE',
      amount: 399,
      maintenanceType: undefined,
      partsCost: undefined,
      laborCost: undefined,
      nextMaintenanceDate: undefined,
      nextMaintenanceOdometer: undefined,
      maintenanceItems: [
        {
          maintenanceType: 'OIL_CHANGE',
          title: 'Troca de óleo',
          laborCost: 100,
          parts: [{ name: 'Óleo', quantity: 4, unitCost: 75 }],
        },
      ],
    };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow(
      'O valor informado deve corresponder à soma da mão de obra e das peças dos serviços de manutenção.',
    );

    expect(tx.vehicleOperation.create).not.toHaveBeenCalled();
    expect(tx.financialObligation.create).not.toHaveBeenCalled();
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
        status: 'ACTIVE',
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

  it('divide o pagamento entre conta e cartão sem duplicar o total da operação', async () => {
    const dto = {
      ...baseDto(),
      amount: 1000,
      accountId: 'account-1',
      paymentMethod: FinancialPaymentMethod.PIX,
      accountAmount: 300,
      creditCardAmount: 700,
      creditCardId: 'card-1',
      installmentCount: 3,
    };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.transaction.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        accountId: 'account-1',
        paymentMethod: FinancialPaymentMethod.PIX,
        type: TransactionType.EXPENSE,
      }),
    });
    expect(tx.transaction.create.mock.calls[0][0].data.amount.toString()).toBe(
      '300',
    );

    expect(createCreditCardPurchase.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: 'tenant-1',
        userId: 'user-1',
        creditCardId: 'card-1',
        categoryId: 'category-1',
        title: 'Abastecimento',
        totalAmount: '700.00',
        installmentCount: 3,
      }),
      undefined,
      tx,
    );

    expect(tx.vehicleOperation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        transactionId: 'transaction-1',
        creditCardPurchaseId: 'purchase-1',
        financialStatus: 'PAID',
      }),
    });
    expect(
      tx.vehicleOperation.create.mock.calls[0][0].data.amount.toString(),
    ).toBe('1000');

    expect(tx.financialObligation.create).not.toHaveBeenCalled();
    expect(tx.transaction.create).toHaveBeenCalledTimes(1);
    expect(tx.ledgerEntry.create).toHaveBeenCalledTimes(1);
    expect(tx.account.updateMany).toHaveBeenCalledTimes(1);
    expect(createCreditCardPurchase.execute).toHaveBeenCalledTimes(1);
  });

  it('rejeita pagamento dividido cuja soma não corresponde ao total da operação', async () => {
    const dto = {
      ...baseDto(),
      accountId: 'account-1',
      paymentMethod: FinancialPaymentMethod.PIX,
      accountAmount: 300,
      creditCardAmount: 600,
      creditCardId: 'card-1',
      installmentCount: 3,
    };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow(
      'A soma dos pagamentos pela conta e pelo cartão deve ser igual ao valor total da operação.',
    );

    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(tx.transaction.create).not.toHaveBeenCalled();
    expect(createCreditCardPurchase.execute).not.toHaveBeenCalled();
  });

  it('permite pagar integralmente no cartão no modo dividido sem debitar uma conta', async () => {
    const dto = {
      ...baseDto(),
      amount: 1000,
      accountAmount: 0,
      creditCardAmount: 1000,
      creditCardId: 'card-1',
      installmentCount: 2,
    };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.transaction.create).not.toHaveBeenCalled();
    expect(tx.ledgerEntry.create).not.toHaveBeenCalled();
    expect(tx.account.updateMany).not.toHaveBeenCalled();
    expect(createCreditCardPurchase.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        creditCardId: 'card-1',
        totalAmount: '1000.00',
        installmentCount: 2,
      }),
      undefined,
      tx,
    );
    expect(tx.financialObligation.create).not.toHaveBeenCalled();

    const operation = tx.vehicleOperation.create.mock.calls[0][0].data;
    expect(operation.amount.toString()).toBe('1000');
    expect(operation.creditCardPurchaseId).toBe('purchase-1');
  });

  it('permite pagar integralmente pela conta sem gerar compra no cartão', async () => {
    const dto = {
      ...baseDto(),
      amount: 1000,
      accountAmount: 1000,
      creditCardAmount: 0,
      accountId: 'account-1',
      paymentMethod: FinancialPaymentMethod.PIX,
    };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.transaction.create).toHaveBeenCalledTimes(1);
    expect(tx.ledgerEntry.create).toHaveBeenCalledTimes(1);
    expect(tx.account.updateMany).toHaveBeenCalledTimes(1);
    expect(createCreditCardPurchase.execute).not.toHaveBeenCalled();
    expect(tx.financialObligation.create).not.toHaveBeenCalled();

    const operation = tx.vehicleOperation.create.mock.calls[0][0].data;
    expect(operation.amount.toString()).toBe('1000');
    expect(operation.transactionId).toBe('transaction-1');
  });

  it('calcula o total do pagamento dividido pelos litros e preço por litro', async () => {
    const dto = {
      ...baseDto(),
      amount: undefined,
      liters: 20,
      pricePerLiter: 50,
      accountId: 'account-1',
      paymentMethod: FinancialPaymentMethod.PIX,
      accountAmount: 300,
      creditCardAmount: 700,
      creditCardId: 'card-1',
      installmentCount: 2,
    };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(createCreditCardPurchase.execute).toHaveBeenCalledWith(
      expect.objectContaining({ totalAmount: '700.00' }),
      undefined,
      tx,
    );

    expect(tx.transaction.create.mock.calls[0][0].data.amount.toString()).toBe(
      '300',
    );

    const operation = tx.vehicleOperation.create.mock.calls[0][0].data;
    expect(operation.amount.toString()).toBe('1000');
  });

  it('rejeita quantidade inválida de parcelas na parte paga pelo cartão', async () => {
    const dto = {
      ...baseDto(),
      amount: 1000,
      accountAmount: 0,
      creditCardAmount: 1000,
      creditCardId: 'card-1',
      installmentCount: 49,
    };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow('Informe uma quantidade de parcelas entre 1 e 48.');

    expect(createCreditCardPurchase.execute).not.toHaveBeenCalled();
    expect(tx.vehicleOperation.create).not.toHaveBeenCalled();
  });

  it('exige os dados da conta quando existe valor destinado ao pagamento pela conta', async () => {
    const dto = {
      ...baseDto(),
      accountAmount: 300,
      creditCardAmount: 700,
      creditCardId: 'card-1',
      installmentCount: 3,
    };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow(
      'Para a parte paga pela conta, informe a conta e a forma de pagamento.',
    );

    expect(prisma.$transaction).not.toHaveBeenCalled();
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

  it('não cria planejamento quando a manutenção é registrada sem confirmação', async () => {
    const dto = {
      ...baseDto(),
      type: 'MAINTENANCE',
      maintenanceType: 'OIL_CHANGE',
    };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.vehicleMaintenancePlan.create).not.toHaveBeenCalled();
    expect(tx.vehicleOperation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ maintenancePlanId: null }),
      }),
    );
  });

  it('cria e vincula um novo planejamento quando o usuário confirma', async () => {
    const dto = {
      ...baseDto(),
      type: 'MAINTENANCE',
      title: 'Troca de óleo',
      maintenanceType: 'OIL_CHANGE',
      createMaintenancePlan: true,
      odometer: 12500,
    };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.vehicleMaintenancePlan.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tenantId: 'tenant-1',
          vehicleId: 'vehicle-1',
          title: 'Troca de óleo',
          maintenanceType: 'OIL_CHANGE',
          intervalKm: null,
          intervalMonths: null,
          lastPerformedAt: new Date(dto.date),
          lastPerformedOdometer: 12500,
        }),
        select: { id: true },
      }),
    );
    expect(tx.vehicleOperation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          maintenancePlanId: 'auto-plan-1',
        }),
      }),
    );
  });

  it('atualiza a última execução do plano quando a manutenção é concluída', async () => {
    tx.vehicleOperation.create.mockResolvedValue({
      ...operation,
      status: VehicleOperationStatus.COMPLETED,
    });

    const dto = {
      ...baseDto(),
      type: 'MAINTENANCE',
      maintenanceType: 'OIL_CHANGE',
      maintenancePlanId: 'plan-1',
      odometer: 12500,
      status: VehicleOperationStatus.COMPLETED,
    };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.vehicleMaintenancePlan.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'plan-1',
        tenantId: 'tenant-1',
        vehicleId: 'vehicle-1',
        active: true,
      },
      data: {
        lastPerformedAt: new Date(dto.date),
        lastPerformedOdometer: 12500,
      },
    });
  });

  it('não reinicia o intervalo quando a manutenção está em andamento', async () => {
    tx.vehicleOperation.create.mockResolvedValue({
      ...operation,
      status: VehicleOperationStatus.IN_PROGRESS,
    });

    const dto = {
      ...baseDto(),
      type: 'MAINTENANCE',
      maintenanceType: 'OIL_CHANGE',
      maintenancePlanId: 'plan-1',
      status: VehicleOperationStatus.IN_PROGRESS,
    };

    await useCase.execute('tenant-1', 'user-1', dto as any);

    expect(tx.vehicleMaintenancePlan.findFirst).toHaveBeenCalled();
    expect(tx.vehicleMaintenancePlan.updateMany).not.toHaveBeenCalled();
  });

  it('não permite vincular planejamento a uma operação que não seja manutenção', async () => {
    const dto = {
      ...baseDto(),
      maintenancePlanId: 'plan-1',
    };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow(
      'Um planejamento preventivo só pode ser vinculado a uma manutenção.',
    );

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejeita plano que não pertence ao veículo ou Espaço da operação', async () => {
    tx.vehicleMaintenancePlan.findFirst.mockResolvedValue(null);

    const dto = {
      ...baseDto(),
      type: 'MAINTENANCE',
      maintenancePlanId: 'foreign-plan',
    };

    await expect(
      useCase.execute('tenant-1', 'user-1', dto as any),
    ).rejects.toThrow();

    expect(tx.vehicleOperation.create).not.toHaveBeenCalled();
  });
});
