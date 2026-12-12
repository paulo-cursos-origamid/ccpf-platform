import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { GetVehiclesDashboardUseCase } from './get-vehicles-dashboard.use-case';

// Garante que os indicadores respeitem o Espaço, o período e o estado financeiro.
describe('GetVehiclesDashboardUseCase', () => {
  let prisma: any;
  let useCase: GetVehiclesDashboardUseCase;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-09T15:00:00.000Z'));

    prisma = {
      vehicle: {
        count: jest.fn()
          .mockResolvedValueOnce(2)
          .mockResolvedValueOnce(3),
        findMany: jest.fn().mockResolvedValue([]),
      },
      vehicleOperation: {
        findMany: jest.fn()
          .mockResolvedValueOnce([])
          .mockResolvedValueOnce([])
          .mockResolvedValueOnce([]),
      },
    };

    useCase = new GetVehiclesDashboardUseCase(prisma as PrismaService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('consulta todos os indicadores exclusivamente no Espaço informado', async () => {
    const result = await useCase.execute({ tenantId: 'tenant-1' });

    expect(prisma.vehicle.count).toHaveBeenNthCalledWith(1, {
      where: {
        tenantId: 'tenant-1',
        active: true,
        deletedAt: null,
      },
    });

    expect(prisma.vehicle.count).toHaveBeenNthCalledWith(2, {
      where: {
        tenantId: 'tenant-1',
        deletedAt: null,
      },
    });

    for (const call of prisma.vehicleOperation.findMany.mock.calls) {
      expect(call[0].where.tenantId).toBe('tenant-1');
    }

    expect(result.referenceMonth).toBe('2026-12');
    expect(result.summary).toEqual(expect.objectContaining({
      activeVehicles: 2,
      totalVehicles: 3,
      monthlyPaidTotal: '0.00',
      monthlyPendingAmount: '0.00',
      averageConsumption: null,
    }));
    expect(result.monthlyExpenses).toHaveLength(12);
    expect(result.recentOperations).toEqual([]);
  });

  it('agrupa somente abastecimentos pagos do mês por combustível utilizado', async () => {
    prisma.vehicleOperation.findMany.mockReset()
      .mockResolvedValueOnce([
        {
          id: 'paid-gasoline', vehicleId: 'vehicle-1', type: 'FUELING',
          fuelType: 'GASOLINE', financialStatus: 'PAID',
          date: new Date('2026-12-05T12:00:00.000Z'),
          amount: '200.00', liters: '40.000',
        },
        {
          id: 'paid-ethanol', vehicleId: 'vehicle-1', type: 'FUELING',
          fuelType: 'ETHANOL', financialStatus: 'PAID',
          date: new Date('2026-12-06T12:00:00.000Z'),
          amount: '100.00', liters: '25.000',
        },
        {
          id: 'pending-gasoline', vehicleId: 'vehicle-1', type: 'FUELING',
          fuelType: 'GASOLINE', financialStatus: 'PENDING',
          date: new Date('2026-12-07T12:00:00.000Z'),
          amount: '80.00', liters: '16.000',
        },
        {
          id: 'reversed-gasoline', vehicleId: 'vehicle-1', type: 'FUELING',
          fuelType: 'GASOLINE', financialStatus: 'REVERSED',
          date: new Date('2026-12-08T12:00:00.000Z'),
          amount: '50.00', liters: '10.000',
        },
      ])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    const result = await useCase.execute({ tenantId: 'tenant-1' });

    expect(result.fuelByType).toEqual([
      { fuelType: 'GASOLINE', amount: '200.00', liters: '40.00' },
      { fuelType: 'ETHANOL', amount: '100.00', liters: '25.00' },
    ]);
  });

  it('consulta operações mensais, recentes e abastecimentos sem exclusões lógicas', async () => {
    await useCase.execute({ tenantId: 'tenant-1' });

    const [monthlyQuery, recentQuery, fuelingQuery] =
      prisma.vehicleOperation.findMany.mock.calls.map((call: any[]) => call[0]);

    expect(monthlyQuery.where).toEqual(expect.objectContaining({
      tenantId: 'tenant-1',
      deletedAt: null,
    }));

    expect(recentQuery.where).toEqual(expect.objectContaining({
      tenantId: 'tenant-1',
      deletedAt: null,
    }));

    expect(fuelingQuery.where).toEqual(expect.objectContaining({
      tenantId: 'tenant-1',
      deletedAt: null,
    }));
  });

  it('usa os limites dos últimos doze meses no calendário de São Paulo', async () => {
    await useCase.execute({ tenantId: 'tenant-1' });

    const [monthlyQuery] = prisma.vehicleOperation.findMany.mock.calls[0];

    // A janela de doze meses começa em janeiro, à meia-noite de São Paulo (03:00 UTC).
    expect(monthlyQuery.where.date.gte).toEqual(
      new Date('2026-01-01T03:00:00.000Z'),
    );
    expect(monthlyQuery.where.date.lt).toEqual(
      new Date('2027-01-01T03:00:00.000Z'),
    );
  });

  it('calcula ciclos completos, média recente e previsão após abastecimentos parciais', async () => {
    prisma.vehicle.findMany.mockResolvedValueOnce([
      {
        id: 'vehicle-1',
        name: 'Carro principal',
        plate: 'ABC1D23',
        currentOdometer: 10750,
        tankCapacity: '55.50',
      },
    ]);

    const fueling = (odometer: number, liters: number, fullTank: boolean, day: number, amount: number) => ({
      vehicleId: 'vehicle-1',
      odometer,
      liters,
      fullTank,
      amount,
      date: new Date(`2026-11-${String(day).padStart(2, '0')}T12:00:00.000Z`),
    });

    prisma.vehicleOperation.findMany.mockReset()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        fueling(10000, 30, true, 1, 150),
        fueling(10150, 10, false, 5, 50),
        fueling(10280, 8, false, 10, 40),
        fueling(10400, 22, true, 15, 110),
        fueling(10500, 10, false, 20, 50),
        fueling(10700, 20, true, 25, 100),
        fueling(10750, 5, false, 28, 25),
      ]);

    const result = await useCase.execute({ tenantId: 'tenant-1' });
    const vehicleFuel = result.fuelConsumption[0];

    expect(vehicleFuel.tankCapacityLiters).toBe(55.5);
    expect(vehicleFuel.theoreticalFullTankRangeKm).toBe(555);
    expect(vehicleFuel.completedCyclesCount).toBe(2);
    expect(vehicleFuel.lastCycleDistanceKm).toBe(300);
    expect(vehicleFuel.lastCycleLiters).toBe(30);
    expect(vehicleFuel.lastCycleConsumptionKmPerLiter).toBe(10);
    expect(vehicleFuel.averageConsumptionKmPerLiter).toBe(10);

    // A projeção usa os 300 km observados no último ciclo e acrescenta
    // os 50 km equivalentes aos cinco litros abastecidos parcialmente.
    expect(vehicleFuel.lastFullTankOdometer).toBe(10700);
    expect(vehicleFuel.lastFullTankLiters).toBe(20);
    expect(vehicleFuel.partialLitersSinceLastFullTank).toBe(5);
    expect(vehicleFuel.estimatedBaseCycleDistanceKm).toBe(300);
    expect(vehicleFuel.estimatedRangeKm).toBe(350);
    expect(vehicleFuel.estimatedNextFullTankOdometer).toBe(11050);
    expect(vehicleFuel.distanceSinceLastFullTank).toBe(50);
    expect(vehicleFuel.remainingKm).toBe(300);

    expect(vehicleFuel.recentCycles).toHaveLength(2);
    expect(vehicleFuel.recentCycles[0]).toEqual(expect.objectContaining({
      distanceKm: 300,
      liters: 30,
      consumptionKmPerLiter: 10,
      costPerKm: '0.50',
    }));

    expect(result.summary.averageConsumption).toBe('10.00');
  });

});