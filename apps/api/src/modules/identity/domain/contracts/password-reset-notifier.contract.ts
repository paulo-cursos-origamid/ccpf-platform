import { PasswordResetNotification } from './password-reset-notification.contract';

/** Encapsula a responsabilidade de Password Reset Notifier Contract dentro da aplicação. */
export abstract class PasswordResetNotifierContract {
  /** Executa a operação notify sobre o contexto informado. */
  abstract notify(notification: PasswordResetNotification): Promise<void>;
}
