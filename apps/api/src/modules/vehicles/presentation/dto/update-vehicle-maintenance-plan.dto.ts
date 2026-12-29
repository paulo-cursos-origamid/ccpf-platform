import { PartialType } from '@nestjs/swagger';
import { CreateVehicleMaintenancePlanDto } from './create-vehicle-maintenance-plan.dto';

/** Permite ajustar critérios e referência de execução sem trocar o veículo do plano. */
export class UpdateVehicleMaintenancePlanDto extends PartialType(
  CreateVehicleMaintenancePlanDto,
) {}
