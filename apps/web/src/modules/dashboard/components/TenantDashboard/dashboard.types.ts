/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import type { Transaction } from "@/modules/transactions/types/transaction";
import type { PaymentMethodsSummary } from "@/modules/transactions/types/payment-method-summary";

/** Define o contrato de dados usado por `DashboardMonthData`. */
export interface DashboardMonthData {
  month: string;
  transactions: Transaction[] | null;
  paymentMethodsSummary: PaymentMethodsSummary | null;
  transactionsError: boolean;
  paymentMethodsError: boolean;
}

/** Define o contrato de dados usado por `DashboardFinancial`. */
export interface DashboardFinancial {
  income: number;
  expense: number;
  previousIncome: number;
  previousExpense: number;
  chart: Array<{
    month: string;
    receitas: number | null;
    despesas: number | null;
  }>;
  recent: Transaction[];
}

/** Define o contrato de dados usado por `UpcomingPayment`. */
export interface UpcomingPayment {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
}
