/** Define o contrato de dados usado por `FinancialGoalContribution`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export interface FinancialGoalContribution {
  id: string;
  tenantId: string;
  goalId: string;
  userId: string;
  amount: number;
  date: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}
