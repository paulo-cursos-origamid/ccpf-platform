import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { ManageVehicleMaintenancePlansUseCase } from './manage-vehicle-maintenance-plans.use-case';

// Verifica regras de intervalo, cálculo de vencimento e isolamento por Espaço.
describe('ManageVehicleMaintenancePlansUseCase', () => {
  let useCase: ManageVehicleMaintenancePlansUseCase;
  let prisma: any;

  const vehicle = {
    id: 'vehicle-1',
    currentOdometer: 12000,
  };

  const plan = {
    id: 'plan-1',
    tenantId: 'tenant-1',
    vehicleId: 'vehicle-1',
    title: 'Troca de óleo',
    intervalKm: 10000,
    intervalMonths: null,
    lastPerformedAt: new Date('2026-01-15T12:00:00.000Z'),
    lastPerformedOdometer: 10000,
    active: true,
    vehicle,
  };

  beforeEach(() => {
    prisma = {
      vehicle: {
        findFirst: jest.fn().mockResolvedValue(vehicle),
      },
      vehicleMaintenancePlan: {
        create: jest
          .fn()
          .mockImplementation(({ data }) =>
            Promise.resolve({ ...plan, ...data, vehicle }),
          ),
        findMany: jest.fn().mockResolvedValue([plan]),
        findFirst: jest.fn().mockResolvedValue(plan),
        update: jest
          .fn()
          .mockImplementation(({ data }) =>
            Promise.resolve({ ...plan, ...data, vehicle }),
          ),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };

    useCase = new ManageVehicleMaintenancePlansUseCase(prisma as PrismaService);
  });

  it('cria plano vinculado ao veículo e ao Espaço', async () => {
    await useCase.create('tenant-1', {
      vehicleId: 'vehicle-1',
      title: ' Troca de óleo ',
      intervalKm: 10000,
      lastPerformedAt: '2026-01-15T12:00:00.000Z',
      lastPerformedOdometer: 10000,
    });

    expect(prisma.vehicle.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'vehicle-1',
        tenantId: 'tenant-1',
        deletedAt: null,
        active: true,
      },
      select: { id: true, currentOdometer: true },
    });

    expect(prisma.vehicleMaintenancePlan.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tenantId: 'tenant-1',
        vehicleId: 'vehicle-1',
        title: 'Troca de óleo',
        intervalKm: 10000,
        lastPerformedOdometer: 10000,
      }),
      include: { vehicle: { select: { currentOdometer: true } } },
    });
  });

  it('exige pelo menos um intervalo preventivo', async () => {
    await expect(
      useCase.create('tenant-1', {
        vehicleId: 'vehicle-1',
        title: 'Revisão',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prisma.vehicleMaintenancePlan.create).not.toHaveBeenCalled();
  });

  it('rejeita intervalos que não sejam inteiros positivos', async () => {
    for (const interval of [0, -1, 1.5]) {
      await expect(
        useCase.create('tenant-1', {
          vehicleId: 'vehicle-1',
          title: 'Revisão',
          intervalKm: interval,
        }),
      ).rejects.toThrow(BadRequestException);
    }

    expect(prisma.vehicleMaintenancePlan.create).not.toHaveBeenCalled();
  });

  it('não permite criar plano para veículo de outro Espaço ou inativo', async () => {
    prisma.vehicle.findFirst.mockResolvedValue(null);

    await expect(
      useCase.create('tenant-1', {
        vehicleId: 'vehicle-foreign',
        title: 'Revisão',
        intervalMonths: 12,
      }),
    ).rejects.toThrow(NotFoundException);

    expect(prisma.vehicleMaintenancePlan.create).not.toHaveBeenCalled();
  });

  it('calcula próximo vencimento por quilometragem e situação', async () => {
    const result = await useCase.list('tenant-1');

    expect(result[0]).toEqual(
      expect.objectContaining({
        nextDueOdometer: 20000,
        remainingKm: 8000,
        nextDueDate: null,
        status: 'ON_TRACK',
      }),
    );

    expect(prisma.vehicleMaintenancePlan.findMany).toHaveBeenCalledWith({
      where: {
        tenantId: 'tenant-1',
        active: true,
        vehicle: { deletedAt: null, active: true },
      },
      include: { vehicle: { select: { currentOdometer: true } } },
      orderBy: [{ vehicleId: 'asc' }, { title: 'asc' }],
    });
  });

  it('calcula vencimento por meses quando não existe intervalo em km', async () => {
    const monthlyPlan = {
      ...plan,
      intervalKm: null,
      intervalMonths: 12,
      lastPerformedAt: new Date('2026-01-15T12:00:00.000Z'),
    };
    prisma.vehicleMaintenancePlan.findMany.mockResolvedValue([monthlyPlan]);

    const result = await useCase.list('tenant-1');

    expect(result[0].nextDueDate).toEqual(new Date('2027-01-15T12:00:00.000Z'));
    expect(result[0].nextDueOdometer).toBeNull();
    expect(result[0].remainingKm).toBeNull();
  });

  it('marca como vencido quando a quilometragem limite é atingida', async () => {
    prisma.vehicleMaintenancePlan.findMany.mockResolvedValue([
      {
        ...plan,
        lastPerformedOdometer: 2000,
        intervalKm: 10000,
      },
    ]);

    const result = await useCase.list('tenant-1');

    expect(result[0].nextDueOdometer).toBe(12000);
    expect(result[0].remainingKm).toBe(0);
    expect(result[0].status).toBe('OVERDUE');
  });

  it('lista somente planos ativos do Espaço informado e filtra por veículo', async () => {
    await useCase.list('tenant-2', 'vehicle-2');

    expect(prisma.vehicleMaintenancePlan.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          tenantId: 'tenant-2',
          active: true,
          vehicleId: 'vehicle-2',
          vehicle: { deletedAt: null, active: true },
        },
      }),
    );
  });

  it('atualiza plano somente após encontrá-lo no Espaço', async () => {
    await useCase.update('tenant-1', 'plan-1', {
      title: 'Revisão atualizada',
      intervalKm: 15000,
    });

    expect(prisma.vehicleMaintenancePlan.findFirst).toHaveBeenCalledWith({
      where: { id: 'plan-1', tenantId: 'tenant-1', active: true },
      include: { vehicle: { select: { id: true, currentOdometer: true } } },
    });

    expect(prisma.vehicleMaintenancePlan.update).toHaveBeenCalledWith({
      where: { id_tenantId: { id: 'plan-1', tenantId: 'tenant-1' } },
      data: expect.objectContaining({
        title: 'Revisão atualizada',
        intervalKm: 15000,
        intervalMonths: null,
      }),
      include: { vehicle: { select: { currentOdometer: true } } },
    });
  });

  it('não permite remover todos os intervalos durante atualização', async () => {
    await expect(
      useCase.update('tenant-1', 'plan-1', {
        intervalKm: null,
        intervalMonths: null,
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prisma.vehicleMaintenancePlan.update).not.toHaveBeenCalled();
  });

  it('não atualiza plano inexistente ou pertencente a outro Espaço', async () => {
    prisma.vehicleMaintenancePlan.findFirst.mockResolvedValue(null);

    await expect(
      useCase.update('tenant-1', 'foreign-plan', { title: 'Alteração' }),
    ).rejects.toThrow(NotFoundException);

    expect(prisma.vehicleMaintenancePlan.update).not.toHaveBeenCalled();
  });

  it('arquiva plano usando filtro de Espaço e estado ativo', async () => {
    const result = await useCase.archive('tenant-1', 'plan-1');

    expect(result).toEqual({ id: 'plan-1', active: false });
    expect(prisma.vehicleMaintenancePlan.updateMany).toHaveBeenCalledWith({
      where: { id: 'plan-1', tenantId: 'tenant-1', active: true },
      data: { active: false },
    });
  });

  it('informa quando não encontra plano para arquivar', async () => {
    prisma.vehicleMaintenancePlan.updateMany.mockResolvedValue({ count: 0 });

    await expect(useCase.archive('tenant-1', 'foreign-plan')).rejects.toThrow(
      NotFoundException,
    );
  });
});
