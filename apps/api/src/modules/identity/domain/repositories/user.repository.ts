import { UserEntity } from '../entities/user.entity';

/** Estrutura tipada usada pela aplicação para find Users Options. */
export interface FindUsersOptions {
  page?: number;
  limit?: number;
  search?: string;
}

/** Estrutura tipada usada pela aplicação para find Users Result. */
export interface FindUsersResult {
  users: UserEntity[];
  total: number;
}

/** Implementa o acesso persistente relacionado a User, encapsulando consultas e comandos. */
export abstract class UserRepository {
  /** Cria a ocorrência a partir dos dados fornecidos e devolve a entidade resultante. */
  abstract create(user: UserEntity): Promise<UserEntity>;
  /** Cria for Platform Admin após validar os dados recebidos. */
  createForPlatformAdmin?(user: UserEntity): Promise<UserEntity>;

  /** Executa a operação find By Email sobre o contexto informado. */
  abstract findByEmail(email: string): Promise<UserEntity | null>;

  /** Executa a operação find By Id sobre o contexto informado. */
  abstract findById(id: string): Promise<UserEntity | null>;

  /** Executa a operação find By Verification Token sobre o contexto informado. */
  abstract findByVerificationToken(token: string): Promise<UserEntity | null>;

  /** Executa a operação find By Password Reset Token sobre o contexto informado. */
  abstract findByPasswordResetToken(token: string): Promise<UserEntity | null>;

  /** Lista as ocorrências que satisfaçam os filtros informados. */
  abstract findMany(options?: FindUsersOptions): Promise<FindUsersResult>;

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(user: UserEntity): Promise<UserEntity>;

  /** Executa a operação soft Delete sobre o contexto informado. */
  abstract softDelete(id: string): Promise<void>;
}
