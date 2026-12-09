import { UserRole } from '../entities/user.entity';

/** Encapsula a responsabilidade de Token Provider Contract dentro da aplicação. */
export abstract class TokenProviderContract {
  /** Executa a operação generate Access Token sobre o contexto informado. */
  abstract generateAccessToken(
    userId: string,
    email: string,
    roles: UserRole,
  ): Promise<string>;

  /** Executa a operação generate Refresh Token sobre o contexto informado. */
  abstract generateRefreshToken(userId: string): Promise<string>;

  /** Executa a operação verify Refresh Token sobre o contexto informado. */
  abstract verifyRefreshToken(token: string): Promise<{
    sub: string;
  }>;
}
