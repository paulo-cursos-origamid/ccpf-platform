import type { CategoryDomain } from "@/modules/categories/types";

/** Define o tipo de dados usado por `FinancialObligationType`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export type FinancialObligationType = "PAYABLE" | "RECEIVABLE";

/** Define o tipo de dados usado por `FinancialObligationSourceType`. */
export type FinancialObligationSourceType =
  | "MANUAL"
  | "RECURRING_BILL_OCCURRENCE"
  | "INSTALLMENT"
  | "CREDIT_CARD_INVOICE";

/** Define o tipo de dados usado por `FinancialObligationStatus`. */
export type FinancialObligationStatus =
  | "PENDING"
  | "PARTIALLY_SETTLED"
  | "SETTLED"
  | "CANCELED";

/** Define o contrato de dados usado por `FinancialObligationSettlement`. */
export interface FinancialObligationSettlement {
  id: string;
  obligationId: string;
  tenantId: string;
  userId: string;
  transactionId: string | null;
  principalAmount: string;
  interestAmount: string;
  feeAmount: string;
  discountAmount: string;
  settledAmount: string;
  settledAt: string;
  createdAt: string;
}

/** Define o contrato de dados usado por `FinancialObligation`. */
export interface FinancialObligation {
  id: string;
  tenantId: string;
  userId: string;
  accountId: string;
  categoryId: string;
  subCategoryId: string | null;
  transactionId: string | null;
  type: FinancialObligationType;
  status: FinancialObligationStatus;
  title: string;
  counterparty: string | null;
  amount: string;
  dueDate: string;
  settledAt: string | null;
  description: string | null;
  settlements?: FinancialObligationSettlement[];
  createdAt: string;
  updatedAt: string;
}

/** Define o contrato de dados usado por `FinancialObligationPagination`. */
export interface FinancialObligationPagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

/** Define o contrato de dados usado por `FinancialObligationInstallmentPaymentStatus`. */
export interface FinancialObligationInstallmentPaymentStatus {
  earlyCount: number;
  earlyAmount: string;
  onTimeCount: number;
  onTimeAmount: string;
  overdueCount: number;
  overdueAmount: string;
  currentCount: number;
  currentAmount: string;
}

/** Define o contrato de dados usado por `FinancialObligationSummary`. */
export interface FinancialObligationSummary {
  totalCount: number;
  pendingCount: number;
  partiallySettledCount: number;
  settledCount: number;
  canceledCount: number;
  totalRemainingAmount: string;
  overdueCount: number;
  overdueRemainingAmount: string;
  installmentPaymentStatus?: FinancialObligationInstallmentPaymentStatus;
}

/** Define o contrato de dados usado por `PaginatedFinancialObligationsResponse`. */
export interface PaginatedFinancialObligationsResponse {
  data: FinancialObligation[];
  pagination: FinancialObligationPagination;
  summary: FinancialObligationSummary;
}

/** Define o contrato de dados usado por `ListFinancialObligationsParams`. */
export interface ListFinancialObligationsParams {
  type?: FinancialObligationType;
  status?: FinancialObligationStatus;
  sourceType?: FinancialObligationSourceType;
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  domain?: CategoryDomain;
}

/** Define o contrato de dados usado por `CreateFinancialObligationInput`. */
export interface CreateFinancialObligationInput {
  type: FinancialObligationType;
  title: string;
  amount: string;
  dueDate: string;
  accountId: string;
  categoryId: string;
  subCategoryId?: string;
  counterparty?: string;
  description?: string;
}

/** Define o tipo de dados usado por `UpdateFinancialObligationInput`. */
export type UpdateFinancialObligationInput = Partial<
  Omit<CreateFinancialObligationInput, "subCategoryId" | "counterparty" | "description">
> & {
  subCategoryId?: string | null;
  counterparty?: string | null;
  description?: string | null;
};

/** Define o contrato de dados usado por `SettleFinancialObligationInput`. */
export interface SettleFinancialObligationInput {
  settledAt: string;
  principalAmount?: string;
  interestAmount?: string;
  feeAmount?: string;
  discountAmount?: string;
  transactionId?: string;
  description?: string;
}
