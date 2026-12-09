import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

import { NotificationType } from '../../domain/enums/notification-type.enum';

/** Encapsula a responsabilidade de List Notifications Query Dto dentro da aplicação. */
export class ListNotificationsQueryDto {
  @ApiPropertyOptional({
    description: 'Página atual.',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    description: 'Quantidade de registros por página.',
    example: 20,
    default: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @ApiPropertyOptional({
    description: 'Retorna somente notificações não lidas.',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  unreadOnly?: boolean;

  @ApiPropertyOptional({
    enum: NotificationType,
    description: 'Filtra pelo tipo da notificação.',
  })
  @IsOptional()
  @IsEnum(NotificationType)
  type?: NotificationType;
}
