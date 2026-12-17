import { Injectable } from '@nestjs/common';
import { TransactionType, CategoryDomain } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

/** Implementa o caso de uso List Transactions, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class ListTransactionsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  execute(
    tenantId: string,
    userId: string,
    type?: TransactionType,
    month?: string,
    domain?: CategoryDomain,
  ) {
    const dateFilter = month
      ? (() => {
          const [year, monthNumber] = month.split('-').map(Number);

          return {
            gte: new Date(Date.UTC(year, monthNumber - 1, 1)),
            lt: new Date(Date.UTC(year, monthNumber, 1)),
          };
        })()
      : undefined;

    return this.prisma.transaction.findMany({
      where: {
        tenantId,
        userId,
        deletedAt: null,
        ...(type ? { type } : {}),
        ...(dateFilter ? { date: dateFilter } : {}),
        ...(domain ? { category: { domains: { some: { domain } } } } : {}),
        account: {
          accountMembers: {
            some: { userId, status: 'ACTIVE' },
          },
        },
      },
      include: {
        account: true,
        category: true,
        subCategory: true,
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  }
}
