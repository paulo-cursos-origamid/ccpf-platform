/** Estrutura tipada usada pela aplicação para password Reset Notification. */
export interface PasswordResetNotification {
  email: string;
  token: string;
  resetUrl: string;
}
