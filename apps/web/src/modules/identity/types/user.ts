/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
import { UserRole } from "./user-list";

/** Define o contrato de dados usado por `User`. */
export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  platformPermissions: string[];
}
