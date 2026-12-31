import { Injectable } from '@nestjs/common';
import { LedgerEntryType, Prisma } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

/** Dados recebidos pela operação Get Monthly Closing Balance. */
export interface GetMonthlyClosingBalanceInput {
  tenantId: string;
  userId: string;
  month: string;
}

/** Implementa o caso de uso Get Monthly Closing Balance, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class GetMonthlyClosingBalanceUseCase {
  constructor(private readonly prisma: PrismaService) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: GetMonthlyClosingBalanceInput) {
    const [year, monthNumber] = input.month.split('-').map(Number);
    const endDate = new Date(Date.UTC(year, monthNumber, 1));

    // O fechamento considera apenas lançamentos já contabilizados até o
    // início do mês seguinte. Estornos posteriores não alteram o passado.
    const entries = await this.prisma.ledgerEntry.groupBy({
      by: ['type'],
      where: {
        tenantId: input.tenantId,
        userId: input.userId,
        effectiveAt: { lt: endDate },
        account: {
          is: {
            currency: 'BRL',
            accountMembers: {
              some: {
                userId: input.userId,
                status: 'ACTIVE',
              },
            },
          },
        },
      },
      _sum: { amount: true },
    });

    const balance = entries.reduce((total, entry) => {
      const amount = new Prisma.Decimal(entry._sum.amount ?? 0);

      return entry.type === LedgerEntryType.CREDIT
        ? total.plus(amount)
        : total.minus(amount);
    }, new Prisma.Decimal(0));

    return {
      month: input.month,
      currency: 'BRL',
      closingBalance: balance.toDecimalPlaces(2).toNumber(),
    };
  }
}
