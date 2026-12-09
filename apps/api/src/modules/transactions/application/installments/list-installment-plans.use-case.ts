import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';

/** Implementa o caso de uso List Installment Plans, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class ListInstallmentPlansUseCase {
  constructor(private readonly prisma: PrismaService) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  execute(tenantId: string) {
    return this.prisma.installmentPlan.findMany({
      where: {
        tenantId,
        deletedAt: null,
      },
      include: {
        installments: {
          orderBy: { installmentNumber: 'asc' },
        },
      },
      orderBy: [{ purchaseDate: 'desc' }, { createdAt: 'desc' }],
    });
  }
}
