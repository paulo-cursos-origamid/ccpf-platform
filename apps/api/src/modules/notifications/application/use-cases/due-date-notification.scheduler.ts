import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

import { ProcessDueDateNotificationsUseCase } from './process-due-date-notifications.use-case';

/** Encapsula a responsabilidade de Due Date Notification Scheduler dentro da aplicação. */
@Injectable()
export class DueDateNotificationScheduler {
  private readonly logger = new Logger(DueDateNotificationScheduler.name);
  constructor(
    private readonly processDueDateNotifications: ProcessDueDateNotificationsUseCase,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  @Cron('* * * * *', { timeZone: 'America/Sao_Paulo' })
  async execute(): Promise<void> {
    this.logger.log('Iniciando verificação de vencimentos.');
    try {
      await this.processDueDateNotifications.execute();
      this.logger.log('Verificação de vencimentos concluída.');
    } catch (error) {
      this.logger.error('Falha na verificação de vencimentos.', error instanceof Error ? error.stack : String(error));
    }
  }
}
