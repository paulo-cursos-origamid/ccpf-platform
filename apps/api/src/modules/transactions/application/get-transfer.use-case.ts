import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

@Injectable()
export class GetTransferUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(tenantId: string, userId: string, id: string) {
    // A transferência só pode ser consultada quando o usuário tem acesso às duas contas envolvidas.
    const transfer = await this.prisma.transfer.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
        fromAccount: {
          archivedAt: null,
          accountMembers: {
            some: { userId, status: 'ACTIVE' },
          },
        },
        toAccount: {
          archivedAt: null,
          accountMembers: {
            some: { userId, status: 'ACTIVE' },
          },
        },
      },
      include: {
        fromAccount: {
          select: { id: true, name: true, currency: true },
        },
        toAccount: {
          select: { id: true, name: true, currency: true },
        },
      },
    });

    if (!transfer) {
      throw new NotFoundException('Transferência não encontrada.');
    }

    return transfer;
  }
}
