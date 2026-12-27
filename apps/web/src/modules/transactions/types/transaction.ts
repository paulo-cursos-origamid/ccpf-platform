/** Define o tipo de dados usado por `TransactionType`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export type TransactionType = "INCOME" | "EXPENSE";

/** Define o tipo de dados usado por `FinancialPaymentMethod`. */
export type FinancialPaymentMethod =
  | "CASH"
  | "PIX"
  | "BANK_SLIP"
  | "DEBIT_CARD";

/** Define o contrato de dados usado por `Transaction`. */
export interface Transaction {
  id: string;
  title: string;
  amount: number | string;
  type: TransactionType;
  accountId: string;
  categoryId: string;
  subCategoryId?: string | null;
  date: string;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

/** Define o contrato de dados usado por `Transfer`. */
export interface Transfer {
  id: string;
  amount: number | string;
  description?: string | null;
  createdAt: string;
  fromAccount: { id: string; name: string; currency: string };
  toAccount: { id: string; name: string; currency: string };
}

/** Define o contrato de dados usado por `CreateTransactionInput`. */
export interface CreateTransactionPaymentInput {
  accountId: string;
  paymentMethod: FinancialPaymentMethod;
  amount: string;
}

/** Uma transação pode ter vários pagamentos, cada um associado à sua conta. */
export interface CreateTransactionInput {
  title: string;
  amount: string;
  type: TransactionType;
  paymentMethod?: FinancialPaymentMethod;
  accountId?: string;
  payments?: CreateTransactionPaymentInput[];
  categoryId: string;
  subCategoryId?: string;
  date: string;
  description?: string;
}

/** Representa uma conta retornada na consulta completa da transação. */
export interface TransactionDetailAccount {
  id: string;
  name: string;
  currency?: string;
}

/** Representa um pagamento individual de uma transação. */
export interface TransactionDetailPayment {
  id: string;
  accountId: string;
  paymentMethod: FinancialPaymentMethod;
  amount: number | string;
  account: TransactionDetailAccount;
}

/** Contrato completo retornado por GET /transactions/:id. */
export interface TransactionDetails extends Transaction {
  paymentMethod?: FinancialPaymentMethod | null;
  account: TransactionDetailAccount;
  category: { id: string; name: string };
  subCategory?: { id: string; name: string } | null;
  payments?: TransactionDetailPayment[];

  installments?: Array<{
    id: string;
    installmentNumber: number;
    amount: number | string;
    dueDate: string;
    status: string;
    paidAt?: string | null;
  }>;

  recurringBillOccurrences?: Array<{
    id: string;
    referenceMonth: string;
    dueDate: string;
    expectedAmount?: number | string | null;
    paidAmount?: number | string | null;
    paidAt?: string | null;
    status: string;
    paymentMethod?: FinancialPaymentMethod | null;
  }>;

  financialObligation?: {
    id: string;
    type: string;
    status: string;
    title: string;
    counterparty?: string | null;
    amount: number | string;
    dueDate: string;
    settledAt?: string | null;
    description?: string | null;
  } | null;

  vehicleOperation?: {
    id: string;
    type: string;
    status: string;
    financialStatus: string;
    date: string;
    title: string;
    description?: string | null;
    amount?: number | string | null;
    odometer?: number | null;
    liters?: number | string | null;
    pricePerLiter?: number | string | null;
    station?: string | null;
    workshop?: string | null;
    partsCost?: number | string | null;
    laborCost?: number | string | null;
  } | null;
}
