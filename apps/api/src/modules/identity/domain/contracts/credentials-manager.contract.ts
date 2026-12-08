/** Dados recebidos pela operação Change Password. */
export interface ChangePasswordInput {
  userId: string;
  currentPassword: string;
  newPassword: string;
}

/** Encapsula a responsabilidade de Credentials Manager Contract dentro da aplicação. */
export abstract class CredentialsManagerContract {
  /** Executa a operação change Password sobre o contexto informado. */
  abstract changePassword(input: ChangePasswordInput): Promise<void>;
}
