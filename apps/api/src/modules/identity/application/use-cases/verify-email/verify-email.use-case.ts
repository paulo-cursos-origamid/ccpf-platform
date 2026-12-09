import { Injectable, BadRequestException } from '@nestjs/common';

import { UserRepository } from '../../../domain/repositories/user.repository';

/** Dados recebidos pela operação Verify Email. */
export interface VerifyEmailInput {
  token: string;
}

/** Implementa o caso de uso Verify Email, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class VerifyEmailUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: VerifyEmailInput) {
    const user = await this.userRepository.findByVerificationToken(input.token);

    if (!user) {
      throw new BadRequestException('Invalid verification token');
    }

    if (
      user.verificationTokenExpiresAt &&
      user.verificationTokenExpiresAt < new Date()
    ) {
      throw new BadRequestException('Verification token expired');
    }

    user.verifyEmail();

    await this.userRepository.update(user);

    return {
      message: 'Email verified successfully',
    };
  }
}
