import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { FinancialPaymentMethod, TransactionType } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Representa uma parte do pagamento, debitada de sua própria conta. */
export class CreateTransactionPaymentDto {
  @ApiProperty()
  @IsString()
  accountId!: string;

  @ApiProperty({ enum: FinancialPaymentMethod })
  @IsEnum(FinancialPaymentMethod)
  paymentMethod!: FinancialPaymentMethod;

  @ApiProperty({
    example: '100.00',
    description: 'Valor positivo com até duas casas decimais.',
  })
  @Matches(/^(?=.*[1-9])\d+(?:\.\d{1,2})?$/)
  amount!: string;
}

export class CreateTransactionDto {
  @ApiProperty()
  @IsString()
  @MaxLength(160)
  title!: string;

  @ApiProperty({
    example: '125.50',
    description: 'Valor positivo com até duas casas decimais.',
  })
  @Matches(/^(?=.*[1-9])\d+(?:\.\d{1,2})?$/)
  amount!: string;

  @ApiProperty({ enum: TransactionType })
  @IsEnum(TransactionType)
  type!: TransactionType;

  @ApiPropertyOptional({ enum: FinancialPaymentMethod })
  @IsOptional()
  @IsEnum(FinancialPaymentMethod)
  paymentMethod?: FinancialPaymentMethod;

  @ApiPropertyOptional({
    description: 'Conta utilizada no pagamento único.',
  })
  @IsOptional()
  @IsString()
  accountId?: string;

  @ApiPropertyOptional({
    type: [CreateTransactionPaymentDto],
    description:
      'Pagamentos divididos de uma despesa. A soma deve corresponder ao valor total.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => CreateTransactionPaymentDto)
  payments?: CreateTransactionPaymentDto[];

  @ApiProperty()
  @IsString()
  categoryId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subCategoryId?: string;

  @ApiProperty({ example: '2026-10-22T12:00:00.000Z' })
  @IsDateString()
  date!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;
}
