import { UserRole } from '../../domain/entities/user.entity';

/** Estrutura dos dados transportados pela operação Jwt Payload. */
export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  type: 'access' | 'refresh';
}
