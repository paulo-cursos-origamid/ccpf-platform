/** Define o tipo de dados usado por `FinancialHistoryStatus`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export type FinancialHistoryStatus = "COMPLETED" | "REVERSED";
/** Define o tipo de dados usado por `FinancialHistoryOperationType`. */
export type FinancialHistoryOperationType = "TRANSACTION" | "TRANSFER" | "CREDIT_CARD_INVOICE_PAYMENT";
/** Define o tipo de dados usado por `FinancialHistoryDirection`. */
export type FinancialHistoryDirection = "INCOME" | "EXPENSE" | "TRANSFER";

/** Define o tipo de dados usado por `FinancialHistoryOrigin`. */
export type FinancialHistoryOrigin =
  | "MANUAL"
  | "INSTALLMENT"
  | "RECURRING_BILL"
  | "TRANSFER"
  | "CREDIT_CARD_INVOICE";

/** Representa cada parcela financeira usada para pagar uma transação. */
export interface FinancialHistoryPayment {
  accountId: string;
  accountName: string;
  paymentMethod: string;
  amount: number | string;
}

/** Define o contrato de dados usado por FinancialHistoryItem. */
export interface FinancialHistoryItem {
  id: string;
  operationType: FinancialHistoryOperationType;
  origin: FinancialHistoryOrigin;
  originDescription: string | null;
  title: string;
  description?: string | null;
  date: string;
  amount: number | string;
  direction: FinancialHistoryDirection;
  accountId: string | null;
  accountName: string | null;
  categoryName: string | null;
  fromAccountId: string | null;
  fromAccountName: string | null;
  toAccountId: string | null;
  toAccountName: string | null;
  status: FinancialHistoryStatus;
  payments?: FinancialHistoryPayment[];
}
