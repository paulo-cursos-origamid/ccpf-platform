import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

/** Encapsula a responsabilidade de List Credit Card Invoices Query Dto dentro da aplicação. */
export class ListCreditCardInvoicesQueryDto {
  @ApiPropertyOptional({ description: 'Filtrar por cartão de crédito.' })
  @IsOptional()
  @IsString()
  creditCardId?: string;

  @ApiPropertyOptional({
    description: 'Filtrar pelo status da fatura.',
    enum: ['OPEN', 'CLOSED', 'PAID'],
  })
  @IsOptional()
  @IsIn(['OPEN', 'CLOSED', 'PAID'])
  status?: 'OPEN' | 'CLOSED' | 'PAID';

  @ApiPropertyOptional({
    description: 'Data inicial do período de referência (ISO 8601).',
    example: '2026-01-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  referenceMonthFrom?: string;

  @ApiPropertyOptional({
    description: 'Data final do período de referência (ISO 8601).',
    example: '2026-12-31T23:59:59.999Z',
  })
  @IsOptional()
  @IsDateString()
  referenceMonthTo?: string;

  @ApiPropertyOptional({
    description: 'Número da página.',
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    description: 'Quantidade de faturas por página.',
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
