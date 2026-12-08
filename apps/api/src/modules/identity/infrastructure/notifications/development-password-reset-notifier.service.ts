import { Injectable, Logger } from '@nestjs/common';

import { PasswordResetNotifierContract } from '../../domain/contracts/password-reset-notifier.contract';
import { PasswordResetNotification } from '../../domain/contracts/password-reset-notification.contract';

/** Encapsula a responsabilidade de Development Password Reset Notifier dentro da aplicação. */
@Injectable()
export class DevelopmentPasswordResetNotifier extends PasswordResetNotifierContract {
  private readonly logger = new Logger(DevelopmentPasswordResetNotifier.name);

  /** Executa a operação notify sobre o contexto informado. */
  notify(notification: PasswordResetNotification): Promise<void> {
    this.logger.debug(`Password reset URL: ${notification.resetUrl}`);

    return Promise.resolve();
  }
}
