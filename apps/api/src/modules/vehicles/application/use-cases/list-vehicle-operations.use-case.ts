import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';

/** Consulta o histórico de operações sem atravessar os limites do Espaço ativo. */
@Injectable()
export class ListVehicleOperationsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  /** Lista operações somente após confirmar que o veículo pertence ao Espaço. */
  async execute(tenantId: string, vehicleId: string) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: {
        id: vehicleId,
        tenantId,
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!vehicle) {
      throw new NotFoundException('Veículo não encontrado neste Espaço.');
    }

    return this.prisma.vehicleOperation.findMany({
      where: {
        tenantId,
        vehicleId,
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
  }
}
