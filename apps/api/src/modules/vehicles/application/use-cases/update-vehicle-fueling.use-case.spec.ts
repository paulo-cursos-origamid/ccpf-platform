import { BadRequestException, NotFoundException } from '@nestjs/common';
import { VehicleOperationType } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { UpdateVehicleFuelingUseCase } from './update-vehicle-fueling.use-case';

describe('UpdateVehicleFuelingUseCase', () => {
  let useCase: UpdateVehicleFuelingUseCase;
  let findFirst: jest.Mock;
  let updateMany: jest.Mock;

  beforeEach(() => {
    findFirst = jest.fn();
    updateMany = jest.fn();

    useCase = new UpdateVehicleFuelingUseCase({
      vehicleOperation: { findFirst, updateMany },
    } as unknown as PrismaService);
  });

  it('corrige tanque cheio sem alterar outros campos da operação', async () => {
    findFirst
      .mockResolvedValueOnce({
        id: 'operation-1',
        type: VehicleOperationType.FUELING,
      })
      .mockResolvedValueOnce({
        id: 'operation-1',
        fullTank: true,
      });
    updateMany.mockResolvedValue({ count: 1 });

    await expect(
      useCase.execute('tenant-1', 'operation-1', true),
    ).resolves.toEqual({
      id: 'operation-1',
      fullTank: true,
    });

    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: 'operation-1',
        tenantId: 'tenant-1',
        type: VehicleOperationType.FUELING,
        deletedAt: null,
      },
      data: { fullTank: true },
    });
  });

  it('não permite corrigir operação de outro Espaço ou inexistente', async () => {
    findFirst.mockResolvedValue(null);

    await expect(
      useCase.execute('tenant-1', 'operation-1', true),
    ).rejects.toThrow(NotFoundException);

    expect(updateMany).not.toHaveBeenCalled();
  });

  it('não permite corrigir manutenção ou despesa como abastecimento', async () => {
    findFirst.mockResolvedValue({
      id: 'operation-1',
      type: VehicleOperationType.MAINTENANCE,
    });

    await expect(
      useCase.execute('tenant-1', 'operation-1', true),
    ).rejects.toThrow(BadRequestException);

    expect(updateMany).not.toHaveBeenCalled();
  });

  it('detecta operação removida entre a consulta e a atualização', async () => {
    findFirst.mockResolvedValue({
      id: 'operation-1',
      type: VehicleOperationType.FUELING,
    });
    updateMany.mockResolvedValue({ count: 0 });

    await expect(
      useCase.execute('tenant-1', 'operation-1', true),
    ).rejects.toThrow(NotFoundException);
  });
});
