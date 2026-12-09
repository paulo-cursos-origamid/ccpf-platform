/** Define o tipo de dados usado por `FinancialGoalStatus`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export type FinancialGoalStatus = "ACTIVE" | "COMPLETED" | "ARCHIVED";

/** Define o contrato de dados usado por `FinancialGoalProgress`. */
export interface FinancialGoalProgress {
  contributionsAmount: number;
  transfersAmount: number;
  totalAmount: number;
  remainingAmount: number;
  percentage: number;
}

/** Define o contrato de dados usado por `FinancialGoal`. */
export interface FinancialGoal {
  id: string;
  tenantId: string;
  userId: string;
  name: string;
  description: string | null;
  linkedAccountId: string | null;
  targetAmount: number;
  targetDate: string | null;
  status: FinancialGoalStatus;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

/** Define o contrato de dados usado por `FinancialGoalListItem`. */
export interface FinancialGoalListItem {
  goal: FinancialGoal;
  progress: FinancialGoalProgress;
  effectiveStatus: FinancialGoalStatus;
}

/** Define o contrato de dados usado por `CreateFinancialGoalInput`. */
export interface CreateFinancialGoalInput {
  name: string;
  description?: string;
  targetAmount: number;
  targetDate?: string;
  linkedAccountId?: string;
}

/** Define o contrato de dados usado por `AddFinancialGoalContributionInput`. */
export interface AddFinancialGoalContributionInput {
  amount: number;
  date?: string;
  description?: string;
}
