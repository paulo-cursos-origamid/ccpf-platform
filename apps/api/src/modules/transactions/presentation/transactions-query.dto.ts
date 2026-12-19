import { ApiPropertyOptional } from '@nestjs/swagger';
import { TransactionType, CategoryDomain } from '@prisma/client';
import { IsEnum, IsOptional, Matches } from 'class-validator';

/** Encapsula a responsabilidade de Transactions Query Dto dentro da aplicação. */
export class TransactionsQueryDto {
  @ApiPropertyOptional({
    description: 'Filtra pelo mês de referência no formato YYYY-MM.',
    example: '2026-11',
  })
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'O mês deve estar no formato YYYY-MM.',
  })
  month?: string;

  @ApiPropertyOptional({
    description: 'Filtra por INCOME ou EXPENSE.',
    enum: TransactionType,
  })
  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;

  @ApiPropertyOptional({
    description: 'Filtra pelo domínio funcional da categoria.',
    enum: CategoryDomain,
  })
  @IsOptional()
  @IsEnum(CategoryDomain)
  domain?: CategoryDomain;
}
