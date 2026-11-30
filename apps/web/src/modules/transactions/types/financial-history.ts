export type FinancialHistoryStatus = "COMPLETED" | "REVERSED";
export type FinancialHistoryOperationType = "TRANSACTION" | "TRANSFER" | "CREDIT_CARD_INVOICE_PAYMENT";
export type FinancialHistoryDirection = "INCOME" | "EXPENSE" | "TRANSFER";

export type FinancialHistoryOrigin =
  | "MANUAL"
  | "INSTALLMENT"
  | "RECURRING_BILL"
  | "TRANSFER"
  | "CREDIT_CARD_INVOICE";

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
}
