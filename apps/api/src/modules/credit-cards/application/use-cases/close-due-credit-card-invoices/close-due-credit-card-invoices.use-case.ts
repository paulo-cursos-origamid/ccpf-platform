import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/database/prisma.service';

/**
 * Fecha faturas de cartão cuja data civil de fechamento já chegou.
 * A atualização é separada por Espaço para preservar explicitamente
 * o isolamento entre tenants durante o processamento agendado.
 */
@Injectable()
export class CloseDueCreditCardInvoicesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Identifica os Espaços com faturas elegíveis e fecha somente registros
   * ainda OPEN. A condição é repetida na atualização para tornar a operação
   * segura contra execuções concorrentes e preservar faturas já pagas.
   */
  async execute(): Promise<number> {
    const closingDateLimit = this.getTodayInSaoPauloAsUtcDate();

    const tenants = await this.prisma.creditCardInvoice.findMany({
      where: {
        status: 'OPEN',
        closingDate: {
          lte: closingDateLimit,
        },
      },
      select: {
        tenantId: true,
      },
      distinct: ['tenantId'],
    });

    let closedCount = 0;

    for (const tenant of tenants) {
      const result = await this.prisma.creditCardInvoice.updateMany({
        where: {
          tenantId: tenant.tenantId,
          status: 'OPEN',
          closingDate: {
            lte: closingDateLimit,
          },
        },
        data: {
          status: 'CLOSED',
        },
      });

      closedCount += result.count;
    }

    return closedCount;
  }

  /**
   * closingDate é persistida como meia-noite UTC representando a data civil.
   * Por isso, obtemos o dia atual em São Paulo e o reconstruímos como
   * meia-noite UTC, sem deslocar o fechamento para o dia anterior.
   */
  private getTodayInSaoPauloAsUtcDate(): Date {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());

    const year = parts.find((part) => part.type === 'year')?.value;
    const month = parts.find((part) => part.type === 'month')?.value;
    const day = parts.find((part) => part.type === 'day')?.value;

    if (!year || !month || !day) {
      throw new Error('Não foi possível determinar a data atual em São Paulo.');
    }

    return new Date(`${year}-${month}-${day}T00:00:00.000Z`);
  }
}
