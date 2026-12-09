/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
import type { TenantRole } from "./tenant-role";

// Representa um Tenant disponibilizado pelo backend para o usuário autenticado.
/** Define o contrato de dados usado por `Tenant`. */
export interface Tenant {
  nameConfirmed: boolean;
  id: string;
  name: string;
  slug: string;
  role: TenantRole;
  origin: "EXISTING_USER" | "TENANT_CREATED";
}
