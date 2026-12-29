import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { VehicleMaintenanceType } from '@prisma/client';

/** Define os critérios preventivos e a referência da última execução conhecida. */
export class CreateVehicleMaintenancePlanDto {
  @IsString()
  vehicleId!: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsEnum(VehicleMaintenanceType)
  maintenanceType?: VehicleMaintenanceType;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  intervalKm?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  intervalMonths?: number;

  @IsOptional()
  @IsDateString()
  lastPerformedAt?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  lastPerformedOdometer?: number;
}
