import type { Transaction } from "@/modules/transactions/types/transaction";
import type { PaymentMethodsSummary } from "@/modules/transactions/types/payment-method-summary";

export interface DashboardMonthData {
  month: string;
  transactions: Transaction[] | null;
  paymentMethodsSummary: PaymentMethodsSummary | null;
  transactionsError: boolean;
  paymentMethodsError: boolean;
}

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

export interface UpcomingPayment {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
}
