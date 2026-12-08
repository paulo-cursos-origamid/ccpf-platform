import { Injectable, Inject, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { UserRepository } from '../../../domain/repositories/user.repository';
import { PasswordHasherContract } from '../../../domain/contracts/password-hasher.contract';
import { TokenProviderContract } from '../../../domain/contracts/token-provider.contract';
import { UserRole } from '../../../domain/entities/user.entity';
import { PlatformAuthorizationRepository } from '../../../domain/repositories/platform-authorization.repository';

/** Dados recebidos pela operação Login. */
export interface LoginInput {
  email: string;
  password: string;
}

/** Resultado retornado pela operação Login. */
export interface LoginOutput {
  accessToken: string;

  refreshToken: string;

  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    platformPermissions: string[];
  };
}

/** Implementa o caso de uso Login, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class LoginUseCase {
  constructor(
    private readonly userRepository: UserRepository,

    @Inject(PasswordHasherContract)
    private readonly passwordHasher: PasswordHasherContract,

    @Inject(TokenProviderContract)
    private readonly tokenProvider: TokenProviderContract,

    private readonly platformAuthorizationRepository: PlatformAuthorizationRepository,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: LoginInput): Promise<LoginOutput> {
    const user = await this.userRepository.findByEmail(input.email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await this.passwordHasher.compare(
      input.password,
      user.password,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.emailVerified) {
      throw new UnauthorizedException(
        'Please verify your email before logging in',
      );
    }

    user.updateLastLogin();

    const accessToken = await this.tokenProvider.generateAccessToken(
      user.id,
      user.email,
      user.role,
    );

    const refreshToken = await this.tokenProvider.generateRefreshToken(user.id);

    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);

    user.setRefreshToken(refreshTokenHash);

    await this.userRepository.update(user);

    const platformPermissions =
      await this.platformAuthorizationRepository.getUserPermissions(user.id);

    return {
      accessToken,
      refreshToken,

      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        platformPermissions,
      },
    };
  }
}
