import { Injectable } from '@nestjs/common';

import { UserRepository } from '../../../domain/repositories/user.repository';

/** Dados recebidos pela operação Logout. */
export interface LogoutInput {
  userId: string;
}

/** Implementa o caso de uso Logout, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class LogoutUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: LogoutInput): Promise<void> {
    const user = await this.userRepository.findById(input.userId);

    if (!user) {
      return;
    }

    user.setRefreshToken(null);

    await this.userRepository.update(user);
  }
}
