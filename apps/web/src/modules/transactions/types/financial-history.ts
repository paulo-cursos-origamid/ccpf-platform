
/** Define o tipo de dados usado por `FinancialHistoryStatus`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export type FinancialHistoryStatus = "COMPLETED" | "REVERSED";
/** Define o tipo de dados usado por `FinancialHistoryOperationType`. */
export type FinancialHistoryOperationType = "TRANSACTION" | "TRANSFER" | "CREDIT_CARD_INVOICE_PAYMENT";
/** Define o tipo de dados usado por `FinancialHistoryDirection`. */
export type FinancialHistoryDirection = "INCOME" | "EXPENSE" | "TRANSFER";

/** Identifica a operação que será carregada pelo modal compartilhado. */
export type FinancialOperationSelection =
  | { operationType: "TRANSACTION"; id: string }
  | { operationType: "TRANSFER"; id: string }
  | {
      operationType: "CREDIT_CARD_INVOICE_PAYMENT";
      id: string;
      invoiceId: string;
      amount: number | string;
      date: string;
      accountName: string | null;
    };

/** Define o tipo de dados usado por `FinancialHistoryOrigin`. */
export type FinancialHistoryOrigin =
  | "MANUAL"
  | "INSTALLMENT"
  | "RECURRING_BILL"
  | "TRANSFER"
  | "CREDIT_CARD_INVOICE";

/**
 * Meios de pagamento reconhecidos pelo histórico financeiro.
 * A mesma lista alimenta os filtros das movimentações globais e por conta.
 */
export const FINANCIAL_PAYMENT_METHOD_OPTIONS = [
  { value: "CASH", label: "Dinheiro" },
  { value: "PIX", label: "PIX" },
  { value: "BANK_SLIP", label: "Boleto" },
  { value: "DEBIT_CARD", label: "Cartão de débito" },
  { value: "CREDIT_CARD", label: "Cartão de crédito" },
] as const;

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
  invoiceId?: string | null;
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
