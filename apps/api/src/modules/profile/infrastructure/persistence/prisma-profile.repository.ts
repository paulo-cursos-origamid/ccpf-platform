import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../infrastructure/database/prisma.service';

import {
  ProfileData,
  ProfileRepository,
  UpdateProfileData,
} from '../../domain/repositories/profile.repository';

/** Implementa o acesso persistente relacionado a Prisma Profile, encapsulando consultas e comandos. */
@Injectable()
export class PrismaProfileRepository implements ProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Executa a operação find By User Id sobre o contexto informado. */
  async findByUserId(userId: string): Promise<ProfileData | null> {
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    if (!user) {
      return null;
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
    };
  }

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  async update(userId: string, data: UpdateProfileData): Promise<ProfileData> {
    const user = await this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        ...(data.name !== undefined && {
          name: data.name,
        }),

        ...(data.email !== undefined && {
          email: data.email,
        }),
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
    };
  }
}
