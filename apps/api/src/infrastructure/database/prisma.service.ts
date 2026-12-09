import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/** Encapsula a lógica de aplicação relacionada a Prisma e coordena seus efeitos. */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  /** Inicializa a dependência quando o módulo do Nest entra em funcionamento. */
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  /** Libera recursos da dependência antes de o módulo ser encerrado. */
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
