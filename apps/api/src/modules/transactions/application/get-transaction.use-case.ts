import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

/** Implementa o caso de uso Get Transaction, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class GetTransactionUseCase {
  constructor(private readonly prisma: PrismaService) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(tenantId: string, userId: string, id: string) {
    const transaction = await this.prisma.transaction.findFirst({
      where: {
        id,
        tenantId,
        userId,
        deletedAt: null,
        account: {
          accountMembers: {
            some: { userId, status: 'ACTIVE' },
          },
        },
        // O detalhe só pode ser exibido quando o usuário acessa
        // todas as contas que participaram de um pagamento composto.
        payments: {
          every: {
            account: {
              accountMembers: {
                some: { userId, status: 'ACTIVE' },
              },
            },
          },
        },
      },
      include: {
        account: true,
        category: true,
        subCategory: true,
        payments: {
          include: {
            account: true,
          },
        },
        installments: true,
        recurringBillOccurrences: true,
        financialObligation: true,
        vehicleOperation: true,
      },
    });

    if (!transaction) {
      throw new NotFoundException('Transação não encontrada.');
    }

    return transaction;
  }
}
