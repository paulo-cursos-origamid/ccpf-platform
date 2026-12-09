/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
import type { AccountStatus } from "./account-status";
import type { AccountType } from "./account-type";
import type { AccountMemberRole } from "./account-member-role";

/** Define o contrato de dados usado por `Account`. */
export interface Account {
  id: string;
  name: string;
  role: AccountMemberRole;
  type: AccountType;
  currency: string;
  initialBalance: number;
  balance: number;
  status: AccountStatus;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
