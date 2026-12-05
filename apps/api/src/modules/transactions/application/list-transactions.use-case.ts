import { Injectable } from '@nestjs/common';
import { TransactionType } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

@Injectable()
export class ListTransactionsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  execute(
    tenantId: string,
    userId: string,
    type?: TransactionType,
    month?: string,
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
