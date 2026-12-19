import { CategoryDomain } from '@prisma/client';
import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../infrastructure/database/prisma.service';

/** Implementa o caso de uso List Recurring Bills, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class ListRecurringBillsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(tenantId: string, userId: string, domain?: CategoryDomain) {
    const bills = await this.prisma.recurringBill.findMany({
      where: {
        tenantId,
        ...(domain ? { category: { domains: { some: { domain } } } } : {}),
        account: {
          archivedAt: null,
          accountMembers: {
            some: {
              userId,
              status: 'ACTIVE',
            },
          },
        },
      },
      include: {
        account: {
          select: {
            id: true,
            name: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        subCategory: {
          select: {
            id: true,
            name: true,
          },
        },
        occurrences: {
          orderBy: {
            dueDate: 'asc',
          },
        },
      },
      orderBy: [{ isActive: 'desc' }, { dueDay: 'asc' }, { title: 'asc' }],
    });

    return bills.map((bill) => ({
      ...bill,
      expectedAmount: bill.expectedAmount?.toString() ?? null,
      occurrences: bill.occurrences.map((occurrence) => ({
        ...occurrence,
        expectedAmount: occurrence.expectedAmount?.toString() ?? null,
        paidAmount: occurrence.paidAmount?.toString() ?? null,
      })),
    }));
  }
}
