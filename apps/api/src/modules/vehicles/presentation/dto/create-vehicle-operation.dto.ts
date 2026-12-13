import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  Max,
} from 'class-validator';
import {
  FinancialPaymentMethod,
  VehicleExpenseCategory,
  VehicleFuelType,
  VehicleMaintenanceType,
  VehicleOperationStatus,
  VehicleOperationType,
} from '@prisma/client';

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

  @IsOptional()
  @IsString()
  creditCardId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(48)
  installmentCount?: number;
}
