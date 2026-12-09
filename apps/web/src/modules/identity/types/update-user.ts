/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
import { UserRole } from "./user-list";

/** Define o contrato de dados usado por `UpdateUserInput`. */
export interface UpdateUserInput {
  name?: string;
  email?: string;
  role?: UserRole;
  isActive?: boolean;
}