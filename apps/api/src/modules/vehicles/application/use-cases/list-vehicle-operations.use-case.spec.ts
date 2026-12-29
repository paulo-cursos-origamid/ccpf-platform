import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { ListVehicleOperationsUseCase } from './list-vehicle-operations.use-case';

// Garante que o histórico seja consultado somente dentro do Espaço e veículo autorizados.
describe('ListVehicleOperationsUseCase', () => {
  let prisma: any;
  let useCase: ListVehicleOperationsUseCase;

  beforeEach(() => {
    prisma = {
      vehicle: {
        findFirst: jest.fn().mockResolvedValue({ id: 'vehicle-1' }),
      },
      vehicleOperation: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'operation-1', vehicleId: 'vehicle-1' },
        ]),
      },
    };

    useCase = new ListVehicleOperationsUseCase(prisma as PrismaService);
  });

  it('confirma a propriedade do veículo antes de consultar o histórico', async () => {
    await useCase.execute('tenant-1', 'vehicle-1');

    expect(prisma.vehicle.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'vehicle-1',
        tenantId: 'tenant-1',
        deletedAt: null,
      },
      select: { id: true },
    });
  });

  it('lista somente operações não excluídas do veículo e Espaço informados', async () => {
    const result = await useCase.execute('tenant-1', 'vehicle-1');

    expect(prisma.vehicleOperation.findMany).toHaveBeenCalledWith({
      where: {
        tenantId: 'tenant-1',
        vehicleId: 'vehicle-1',
        deletedAt: null,
      },
      include: {
                maintenanceItems: {
          include: {
            parts: true,
          },
        },
transaction: {
          select: {
            id: true,
            accountId: true,
            categoryId: true,
            amount: true,
            paymentMethod: true,
            date: true,
          },
        },
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });

    expect(result).toHaveLength(1);
  });

  it('não consulta operações quando o veículo não pertence ao Espaço', async () => {
    prisma.vehicle.findFirst.mockResolvedValue(null);

    await expect(
      useCase.execute('tenant-1', 'vehicle-foreign'),
    ).rejects.toThrow(NotFoundException);

    expect(prisma.vehicleOperation.findMany).not.toHaveBeenCalled();
  });
});
