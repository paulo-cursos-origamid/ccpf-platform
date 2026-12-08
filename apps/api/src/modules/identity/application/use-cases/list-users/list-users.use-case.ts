import { Injectable } from '@nestjs/common';

import {
  FindUsersOptions,
  UserRepository,
} from '../../../domain/repositories/user.repository';

/** Dados recebidos pela operação List Users. */
export interface ListUsersInput {
  page?: number;
  limit?: number;
  search?: string;
}

/** Resultado retornado pela operação List Users. */
export interface ListUsersOutput {
  users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    emailVerified: boolean;
    createdAt: Date;
    updatedAt: Date;
    lastLoginAt: Date | null;
  }>;

  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/** Implementa o caso de uso List Users, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class ListUsersUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: ListUsersInput): Promise<ListUsersOutput> {
    const page = Math.max(input.page ?? 1, 1);
    const limit = Math.min(Math.max(input.limit ?? 20, 1), 100);

    const options: FindUsersOptions = {
      page,
      limit,
      search: input.search,
    };

    const result = await this.userRepository.findMany(options);

    return {
      users: result.users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        lastLoginAt: user.lastLoginAt,
      })),

      pagination: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      },
    };
  }
}
