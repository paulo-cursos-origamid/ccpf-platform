import { Injectable } from '@nestjs/common';

import {
  ChangePasswordData,
  ProfileCredentialsContract,
} from '../../../domain/contracts/profile-credentials.contract';

/** Dados recebidos pela operação Change My Password. */
export interface ChangeMyPasswordInput {
  userId: string;
  currentPassword: string;
  newPassword: string;
}

/** Implementa o caso de uso Change My Password, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class ChangeMyPasswordUseCase {
  constructor(private readonly credentials: ProfileCredentialsContract) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: ChangeMyPasswordInput): Promise<void> {
    const data: ChangePasswordData = {
      currentPassword: input.currentPassword,
      newPassword: input.newPassword,
    };

    await this.credentials.changePassword(input.userId, data);
  }
}
