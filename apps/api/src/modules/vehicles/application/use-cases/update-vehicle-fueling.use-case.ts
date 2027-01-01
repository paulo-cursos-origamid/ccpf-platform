import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { VehicleOperationType } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';

/**
 * Corrige somente a classificação de tanque cheio.
 * Não recria a operação nem repete qualquer efeito financeiro.
 */
@Injectable()
export class UpdateVehicleFuelingUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(tenantId: string, operationId: string, fullTank: boolean) {
    const operation = await this.prisma.vehicleOperation.findFirst({
      where: {
        id: operationId,
        tenantId,
        deletedAt: null,
      },
      select: {
        id: true,
        type: true,
      },
    });

    if (!operation) {
      throw new NotFoundException('Abastecimento não encontrado neste Espaço.');
    }

    if (operation.type !== VehicleOperationType.FUELING) {
      throw new BadRequestException(
        'Somente abastecimentos permitem corrigir o indicador de tanque cheio.',
      );
    }

    // A atualização isolada impede duplicação de transações e lançamentos no ledger.
    const updated = await this.prisma.vehicleOperation.updateMany({
      where: {
        id: operationId,
        tenantId,
        type: VehicleOperationType.FUELING,
        deletedAt: null,
      },
      data: { fullTank },
    });

    if (updated.count !== 1) {
      throw new NotFoundException(
        'Não foi possível atualizar o abastecimento.',
      );
    }

    const result = await this.prisma.vehicleOperation.findFirst({
      where: {
        id: operationId,
        tenantId,
        deletedAt: null,
      },
      select: {
        id: true,
        fullTank: true,
      },
    });

    if (!result) {
      throw new NotFoundException(
        'Abastecimento não encontrado após a atualização.',
      );
    }

    return result;
  }
}
