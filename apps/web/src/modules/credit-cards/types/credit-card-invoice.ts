/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
import type { FinancialPaymentMethod } from "@/modules/transactions/types/transaction";
/** Define o contrato de dados usado por `CreditCardInvoiceSettlement`. */
export interface CreditCardInvoiceSettlement {
  principalAmount: string;
  interestAmount: string;
  feeAmount: string;
  discountAmount: string;
  settledAt: string;
}

/** Define o tipo de dados usado por `CreditCardInvoiceStatus`. */
export type CreditCardInvoiceStatus = "OPEN" | "CLOSED" | "PAID";

/** Define o contrato de dados usado por `CreditCardInvoiceIndicators`. */
export interface CreditCardInvoiceIndicators {
  totalAmount: string;
  installmentCount: number;
  purchaseCount: number;
  principalPaidAmount: string;
  paidAmount: string;
  remainingAmount: string;
  interestAmount: string;
  feeAmount: string;
  discountAmount: string;
  financialObligationStatus: string | null;
}

/** Define o contrato de dados usado por `CreditCardInvoiceInstallment`. */
export interface CreditCardInvoiceInstallment {
  id: string;
  installmentNumber: number;
  amount: string;
  dueDate: string;
}

/** Define o contrato de dados usado por `CreditCardInvoicePurchase`. */
export interface CreditCardInvoicePurchase {
  id: string;
  title: string;
  totalAmount: string;
  purchaseDate: string;
  installmentCount: number;
  invoiceAmount: string;
  canEdit: boolean;
  installments: CreditCardInvoiceInstallment[];
}

/** Define o contrato de dados usado por `CreditCardInvoice`. */
export interface CreditCardInvoice {
  id: string;
  creditCard: {
    id: string;
    name: string;
    brand: string;
    lastFourDigits: string | null;
  };
  referenceMonth: string;
  closingDate: string;
  dueDate: string;
  status: CreditCardInvoiceStatus;
  indicators: CreditCardInvoiceIndicators;
  settlements: CreditCardInvoiceSettlement[];
  purchases: CreditCardInvoicePurchase[];
  createdAt: string;
  updatedAt: string;
}

/** Define o contrato de dados usado por `CreditCardInvoicesPagination`. */
export interface CreditCardInvoicesPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** Define o contrato de dados usado por `ListCreditCardInvoicesResponse`. */
export interface ListCreditCardInvoicesResponse {
  data: CreditCardInvoice[];
  pagination: CreditCardInvoicesPagination;
}

/** Define o contrato de dados usado por `ListCreditCardInvoicesQuery`. */
export interface ListCreditCardInvoicesQuery {
  creditCardId?: string;
  status?: CreditCardInvoiceStatus;
  referenceMonthFrom?: string;
  referenceMonthTo?: string;
  page?: number;
  limit?: number;
}

/** Define o contrato de dados usado por `PayCreditCardInvoiceInput`. */
export interface PayCreditCardInvoiceInput {
  accountId: string;
  settledAt: string;
  paymentMethod: FinancialPaymentMethod;
  principalAmount?: string;
  interestAmount?: string;
  feeAmount?: string;
  discountAmount?: string;
  description?: string;
}
