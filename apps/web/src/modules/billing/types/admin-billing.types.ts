/**
 * Tipos específicos do contexto administrativo do Billing.
 *
 * Estes tipos representam a visão global da plataforma.
 * Diferentemente do Billing do Tenant, o Admin Billing
 * não depende do TenantContext.
 */

import type {
  BillingInterval,
  InvoiceStatus,
  PaymentMethod,
  PaymentStatus,
  SubscriptionStatus,
} from "./billing.types";

/** Dados resumidos do tenant associado a uma fatura administrativa. */
export interface AdminInvoiceTenant {
  id: string;
  name: string;
  slug: string;
}

/** Plano comercial associado à assinatura que originou a fatura. */
export interface AdminInvoicePlan {
  id: string;
  name: string;
  code: string;
  price: number;
  currency: string;
  billingInterval: BillingInterval;
}

/** Define o contrato de dados usado por `AdminInvoiceSubscription`. */
export interface AdminInvoiceSubscription {
  id: string;
  status: SubscriptionStatus;
  startedAt: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  plan: AdminInvoicePlan;
}

/** Define o contrato de dados usado por `AdminInvoicePayment`. */
export interface AdminInvoicePayment {
  id: string;
  reference: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  currency: string;
  paidAt: string | null;
  expiresAt: string | null;
  provider: string | null;
  providerPaymentId: string | null;
  externalReference: string | null;
  pixCopyPaste: string | null;
  bankSlipBarcode: string | null;
  bankSlipDigitableLine: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Define o contrato de dados usado por `AdminInvoice`. */
export interface AdminInvoice {
  id: string;
  tenantId: string;
  subscriptionId: string;
  number: string;
  status: InvoiceStatus;
  amount: number;
  currency: string;
  dueAt: string;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  tenant: AdminInvoiceTenant;
  subscription: AdminInvoiceSubscription;
  latestPayment: AdminInvoicePayment | null;
}

/** Define o contrato de dados usado por `AdminInvoiceDetail`. */
export interface AdminInvoiceDetail
  extends Omit<AdminInvoice, "latestPayment"> {
  payments: AdminInvoicePayment[];
}

/** Define o contrato de dados usado por `AdminInvoiceListParams`. */
export interface AdminInvoiceListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: InvoiceStatus;
}

/** Define o contrato de dados usado por `AdminInvoicePagination`. */
export interface AdminInvoicePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** Define o contrato de dados usado por `AdminInvoiceListResponse`. */
export interface AdminInvoiceListResponse {
  invoices: AdminInvoice[];
  pagination: AdminInvoicePagination;
}
