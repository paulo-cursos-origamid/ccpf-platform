import { InvoiceEntity } from '../entities/invoice.entity';
import { InvoiceStatus } from '../enums/invoice-status.enum';
import { PaymentMethod } from '../enums/payment-method.enum';
import { PaymentStatus } from '../enums/payment-status.enum';
import { SubscriptionStatus } from '../enums/subscription-status.enum';
import { BillingInterval } from '../enums/billing-interval.enum';

/** Estrutura tipada usada pela aplicação para find Admin Invoices Options. */
export interface FindAdminInvoicesOptions {
  page: number;
  limit: number;
  search?: string;
  status?: InvoiceStatus;
}

/** Estrutura tipada usada pela aplicação para admin Invoice Tenant. */
export interface AdminInvoiceTenant {
  id: string;
  name: string;
  slug: string;
}

/** Estrutura tipada usada pela aplicação para admin Invoice Plan. */
export interface AdminInvoicePlan {
  id: string;
  name: string;
  code: string;
  price: number;
  currency: string;
  billingInterval: BillingInterval;
  planPriceId: string;
}

/** Estrutura tipada usada pela aplicação para admin Invoice Subscription. */
export interface AdminInvoiceSubscription {
  id: string;
  status: SubscriptionStatus;
  startedAt: Date;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  plan: AdminInvoicePlan;
}

/** Estrutura tipada usada pela aplicação para admin Invoice Payment. */
export interface AdminInvoicePayment {
  id: string;
  reference: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  currency: string;
  paidAt: Date | null;
  expiresAt: Date | null;
  provider: string | null;
  providerPaymentId: string | null;
  externalReference: string | null;
  pixCopyPaste: string | null;
  bankSlipBarcode: string | null;
  bankSlipDigitableLine: string | null;
  cancellationReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Estrutura tipada usada pela aplicação para admin Invoice Installment. */
export interface AdminInvoiceInstallment {
  id: string;
  number: number;
  totalCount: number;
  amount: number;
  currency: string;
  dueAt: Date;
  paidAt: Date | null;
  status: InvoiceStatus;
  payments: AdminInvoicePayment[];
}

/** Estrutura tipada usada pela aplicação para admin Invoice List Item. */
export interface AdminInvoiceListItem {
  id: string;
  tenantId: string;
  subscriptionId: string;
  number: string;
  status: InvoiceStatus;
  installmentCount: number;
  amount: number;
  currency: string;
  dueAt: Date;
  paidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  tenant: AdminInvoiceTenant;
  subscription: AdminInvoiceSubscription;
  installments: AdminInvoiceInstallment[];
  latestPayment: AdminInvoicePayment | null;
}

/** Estrutura tipada usada pela aplicação para admin Invoice Detail. */
export interface AdminInvoiceDetail {
  id: string;
  tenantId: string;
  subscriptionId: string;
  number: string;
  status: InvoiceStatus;
  installmentCount: number;
  amount: number;
  currency: string;
  dueAt: Date;
  paidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  tenant: AdminInvoiceTenant;
  subscription: AdminInvoiceSubscription;
  installments: AdminInvoiceInstallment[];
  latestPayment: AdminInvoicePayment | null;

  /**
   * Campo legado de compatibilidade.
   *
   * Os pagamentos reais pertencem às parcelas e este campo
   * representa a visão achatada utilizada pelo frontend atual.
   */
  payments: AdminInvoicePayment[];
}
/** Estrutura retornada pelo painel administrativo para o mês comparado. */
export interface FindAdminInvoicesResult {
  invoices: AdminInvoiceListItem[];
  total: number;
}

/**
 * Define o contrato de persistência do domínio Invoice.
 *
 * A implementação concreta pertence à infraestrutura.
 */
export abstract class InvoiceRepository {
  /** Cria a ocorrência a partir dos dados fornecidos. */
  abstract create(invoice: InvoiceEntity): Promise<InvoiceEntity>;

  /** Busca a ocorrência pelo identificador informado. */
  abstract findById(id: string): Promise<InvoiceEntity | null>;

  /** Busca a ocorrência pelo número informado. */
  abstract findByNumber(number: string): Promise<InvoiceEntity | null>;

  /** Executa a operação find By Tenant sobre o contexto informado. */
  abstract findByTenant(tenantId: string): Promise<InvoiceEntity[]>;

  /** Executa a operação find By Subscription sobre o contexto informado. */
  abstract findBySubscription(subscriptionId: string): Promise<InvoiceEntity[]>;

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(invoice: InvoiceEntity): Promise<InvoiceEntity>;

  /**
   * Lista globalmente as Invoices para o painel administrativo.
   */
  abstract findManyForAdmin(
    options: FindAdminInvoicesOptions,
  ): Promise<FindAdminInvoicesResult>;

  /**
   * Consulta globalmente uma Invoice para o painel administrativo.
   */
  abstract findAdminById(id: string): Promise<AdminInvoiceDetail | null>;
}
