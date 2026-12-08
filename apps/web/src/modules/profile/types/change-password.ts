/** Define o contrato de dados usado por `ChangePasswordInput`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

/** Define o contrato de dados usado por `ChangePasswordResponse`. */
export interface ChangePasswordResponse {
  message: string;
}
