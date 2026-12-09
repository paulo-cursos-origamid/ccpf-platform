import { UserRole } from '../../domain/entities/user.entity';

/** Estrutura tipada usada pela aplicação para authenticated User. */
export interface AuthenticatedUser {
  sub: string;
  email: string;
  role: UserRole;
}
