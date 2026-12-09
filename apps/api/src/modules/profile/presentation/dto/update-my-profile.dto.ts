import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

/** Encapsula a responsabilidade de Update My Profile Dto dentro da aplicação. */
export class UpdateMyProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}
