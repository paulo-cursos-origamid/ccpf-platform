import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

import { CloseDueCreditCardInvoicesUseCase } from './close-due-credit-card-invoices.use-case';

/**
 * Executa periodicamente o fechamento das faturas que atingiram
 * sua data de fechamento, sem realizar movimentações financeiras.
 */
@Injectable()
export class CloseDueCreditCardInvoicesScheduler {
  private readonly logger = new Logger(
    CloseDueCreditCardInvoicesScheduler.name,
  );

  constructor(
    private readonly closeDueInvoices: CloseDueCreditCardInvoicesUseCase,
  ) {}

  /** Executa a verificação a cada minuto no calendário de São Paulo. */
  @Cron('* * * * *', { timeZone: 'America/Sao_Paulo' })
  async execute(): Promise<void> {
    try {
      const closedCount = await this.closeDueInvoices.execute();

      if (closedCount > 0) {
        this.logger.log(`${closedCount} fatura(s) fechada(s) automaticamente.`);
      }
    } catch (error) {
      this.logger.error(
        'Falha ao fechar faturas de cartão automaticamente.',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
