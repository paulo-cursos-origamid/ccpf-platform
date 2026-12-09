import { PartialType } from '@nestjs/swagger';
import { CreateVehicleDto } from './create-vehicle.dto';

/** Permite atualizar somente os campos enviados pelo usuário. */
export class UpdateVehicleDto extends PartialType(CreateVehicleDto) {}
