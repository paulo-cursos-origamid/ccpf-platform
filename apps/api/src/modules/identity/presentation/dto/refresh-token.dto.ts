import { IsString } from 'class-validator';

/** Encapsula a responsabilidade de Refresh Token Dto dentro da aplicação. */
export class RefreshTokenDto {
  @IsString()
  refreshToken: string;
}
