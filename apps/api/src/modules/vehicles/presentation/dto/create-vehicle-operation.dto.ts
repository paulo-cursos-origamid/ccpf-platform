import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  Max,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  FinancialPaymentMethod,
  VehicleExpenseCategory,
  VehicleFuelType,
  VehicleMaintenanceType,
  VehicleOperationStatus,
  VehicleOperationType,
} from '@prisma/client';

/**
 * Dados de uma peça pertencente a um serviço de manutenção.
 * Quantidade e valor unitário possuem precisão compatível com o schema Prisma.
 */
export class CreateVehicleMaintenancePartDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  manufacturer?: string;

  @IsOptional()
  @IsString()
  partNumber?: string;

  @IsOptional()
  @IsString()
  supplier?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  quantity?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitCost?: number;

  @IsOptional()
  @IsDateString()
  warrantyUntil?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  warrantyUntilOdometer?: number;

  @IsOptional()
  @IsString()
  warrantyTerms?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

/** Serviço executado dentro de uma operação de manutenção do veículo. */
export class CreateVehicleMaintenanceItemDto {
  @IsEnum(VehicleMaintenanceType)
  maintenanceType!: VehicleMaintenanceType;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  laborCost?: number;

  @IsOptional()
  @IsDateString()
  nextMaintenanceDate?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  nextMaintenanceOdometer?: number;

  @IsOptional()
  @IsDateString()
  laborWarrantyUntil?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  laborWarrantyUntilOdometer?: number;

  @IsOptional()
  @IsString()
  laborWarrantyTerms?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateVehicleMaintenancePartDto)
  parts?: CreateVehicleMaintenancePartDto[];
}

/** Valida os dados comuns e específicos de abastecimentos, manutenções e despesas. */
export class CreateVehicleOperationDto {
  @IsString()
  vehicleId!: string;

  @IsEnum(VehicleOperationType)
  type!: VehicleOperationType;

  @IsOptional()
  @IsEnum(VehicleFuelType)
  fuelType?: VehicleFuelType;

  @IsString()
  title!: string;

  @IsDateString()
  date!: string;

  // Permite informar o vencimento financeiro sem alterar a data da operação.
  // Quando omitido, o caso de uso utiliza a própria data da operação.
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsEnum(VehicleOperationStatus)
  status?: VehicleOperationStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  odometer?: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  amount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0.001)
  liters?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  pricePerLiter?: number;

  @IsOptional()
  @IsBoolean()
  fullTank?: boolean;

  @IsOptional()
  @IsString()
  station?: string;

  @IsOptional()
  @IsString()
  maintenancePlanId?: string;

  @IsOptional()
  @IsBoolean()
  createMaintenancePlan?: boolean;

  @IsOptional()
  @IsEnum(VehicleMaintenanceType)
  maintenanceType?: VehicleMaintenanceType;

  @IsOptional()
  @IsString()
  workshop?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  partsCost?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  laborCost?: number;

  @IsOptional()
  @IsDateString()
  nextMaintenanceDate?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  nextMaintenanceOdometer?: number;

  @IsOptional()
  @IsDateString()
  warrantyUntil?: string;

  // Cada serviço possui custos, previsões, garantias e peças próprios.
  // A lista será persistida junto à operação, sem criar operações financeiras separadas.
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateVehicleMaintenanceItemDto)
  maintenanceItems?: CreateVehicleMaintenanceItemDto[];

  @IsOptional()
  @IsEnum(VehicleExpenseCategory)
  expenseCategory?: VehicleExpenseCategory;

  // Dados financeiros são opcionais para permitir registrar operações ainda não pagas.
  @IsOptional()
  @IsString()
  accountId?: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  subCategoryId?: string;

  @IsOptional()
  @IsEnum(FinancialPaymentMethod)
  paymentMethod?: FinancialPaymentMethod;

  // No pagamento dividido, representa quanto do total será debitado de uma conta.
  @IsOptional()
  @IsNumber()
  @Min(0)
  accountAmount?: number;

  // No pagamento dividido, representa quanto será lançado no cartão de crédito.
  @IsOptional()
  @IsNumber()
  @Min(0)
  creditCardAmount?: number;

  @IsOptional()
  @IsString()
  creditCardId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(48)
  installmentCount?: number;
}
