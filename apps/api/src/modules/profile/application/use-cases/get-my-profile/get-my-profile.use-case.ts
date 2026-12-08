import { Injectable, NotFoundException } from '@nestjs/common';
import { ProfileRepository } from '../../../domain/repositories/profile.repository';

/** Dados recebidos pela operação Get My Profile. */
export interface GetMyProfileInput {
  userId: string;
}

/** Resultado retornado pela operação Get My Profile. */
export interface GetMyProfileOutput {
  id: string;
  name: string;
  email: string;
}

/** Implementa o caso de uso Get My Profile, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class GetMyProfileUseCase {
  constructor(private readonly profileRepository: ProfileRepository) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: GetMyProfileInput): Promise<GetMyProfileOutput> {
    const profile = await this.profileRepository.findByUserId(input.userId);

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    return {
      id: profile.id,
      name: profile.name,
      email: profile.email,
    };
  }
}
