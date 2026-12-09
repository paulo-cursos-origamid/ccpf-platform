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
});
