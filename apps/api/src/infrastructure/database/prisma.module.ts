import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/** Registra e conecta os componentes Nest associados ao módulo Prisma. */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
