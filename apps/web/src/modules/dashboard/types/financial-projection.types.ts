/** Define o contrato de dados usado por `FinancialProjectionMonth`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export interface FinancialProjectionMonth {
  month: string;
  label: string;
  installments: number;
  recurringExpenses: number;
  expenses: number;
  projectedBalance: number;
}

/** Define o contrato de dados usado por `FinancialProjection`. */
export interface FinancialProjection {
  initialBalance: number;
  months: FinancialProjectionMonth[];
}
