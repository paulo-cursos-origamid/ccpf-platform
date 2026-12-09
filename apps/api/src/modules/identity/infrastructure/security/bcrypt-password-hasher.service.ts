import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { PasswordHasherContract } from '../../domain/contracts/password-hasher.contract';

/** Encapsula a lógica de aplicação relacionada a Bcrypt Password Hasher e coordena seus efeitos. */
@Injectable()
export class BcryptPasswordHasherService implements PasswordHasherContract {
  /** Executa a operação hash sobre o contexto informado. */
  async hash(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

  /** Executa a operação compare sobre o contexto informado. */
  async compare(password: string, hash: string): Promise<boolean> {
    if (
      typeof password !== 'string' ||
      password.length === 0 ||
      typeof hash !== 'string' ||
      hash.length === 0
    ) {
      return false;
    }

    try {
      return await bcrypt.compare(password, hash);
    } catch {
      // Hash inválido ou incompatível deve resultar em falha de autenticação.
      return false;
    }
  }
}
