/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
// Define os papéis que um usuário pode exercer dentro de um Tenant.
/** Define o tipo de dados usado por `TenantRole`. */
export type TenantRole =
  | "OWNER"
  | "ADMIN"
  | "MEMBER"
  | "VIEWER";
