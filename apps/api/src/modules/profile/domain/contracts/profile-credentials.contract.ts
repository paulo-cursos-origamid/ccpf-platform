/** Estrutura tipada usada pela aplicação para change Password Data. */
export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

/** Encapsula a responsabilidade de Profile Credentials Contract dentro da aplicação. */
export abstract class ProfileCredentialsContract {
  /** Executa a operação change Password sobre o contexto informado. */
  abstract changePassword(
    userId: string,
    data: ChangePasswordData,
  ): Promise<void>;
}
