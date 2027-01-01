import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsDefined } from 'class-validator';

/** Recebe somente a correção do indicador de tanque cheio. */
export class UpdateVehicleFuelingDto {
  @ApiProperty({
    description: 'Indica se o abastecimento completou o tanque.',
    example: true,
  })
  @IsDefined()
  @IsBoolean()
  fullTank!: boolean;
}
