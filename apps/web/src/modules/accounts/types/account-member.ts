/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
import type { AccountMemberRole } from "./account-member-role";
import type { AccountMemberStatus } from "./account-member-status";

/** Define o contrato de dados usado por `AccountMember`. */
export interface AccountMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: AccountMemberRole;
  status: AccountMemberStatus;
  createdAt: string;
  updatedAt: string;
}
