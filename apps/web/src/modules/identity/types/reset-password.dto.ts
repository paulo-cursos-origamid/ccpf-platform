/** Define o contrato de dados usado por `ResetPasswordDto`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export interface ResetPasswordDto {
  token: string;
  newPassword: string;
}
