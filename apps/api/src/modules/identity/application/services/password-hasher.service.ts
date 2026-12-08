/** Encapsula a responsabilidade de Password Hasher dentro da aplicação. */
export abstract class PasswordHasher {
  /** Executa a operação hash sobre o contexto informado. */
  abstract hash(password: string): Promise<string>;

  /** Executa a operação compare sobre o contexto informado. */
  abstract compare(password: string, hash: string): Promise<boolean>;
}
