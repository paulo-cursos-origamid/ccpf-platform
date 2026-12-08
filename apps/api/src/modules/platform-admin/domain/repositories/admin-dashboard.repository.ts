/**
 * Contrato de leitura do dashboard administrativo da plataforma.
 *
 * Responsabilidade:
 * - Definir exclusivamente os dados agregados necessários ao dashboard.
 * - Representar o escopo de leitura permitido para cada usuário.
 * - Evitar acoplamento do dashboard aos repositórios dos módulos de domínio.
 *
 * Este contrato representa um read model administrativo, e não uma
 * operação de domínio de User, Tenant, Subscription ou Invoice.
 */

export interface AdminDashboardScope {
  users: boolean;
  tenants: boolean;
  subscriptions: boolean;
  billing: boolean;
}

/** Estrutura tipada usada pela aplicação para admin Dashboard Users Summary. */
export interface AdminDashboardUsersSummary {
  total: number;
  active: number;
  inactive: number;
}

/** Estrutura tipada usada pela aplicação para admin Dashboard Tenants Summary. */
export interface AdminDashboardTenantsSummary {
  total: number;
  active: number;
  suspended: number;
  cancelled: number;
}

/** Estrutura tipada usada pela aplicação para admin Dashboard Subscriptions Summary. */
export interface AdminDashboardSubscriptionsSummary {
  total: number;
  pending: number;
  trialing: number;
  active: number;
  pastDue: number;
  suspended: number;
  cancelled: number;
  expired: number;
}

/** Estrutura tipada usada pela aplicação para admin Dashboard Billing Metric. */
export interface AdminDashboardBillingMetric {
  count: number;
  amount: number;
}

/** Estrutura tipada usada pela aplicação para admin Dashboard Billing Summary. */
export interface AdminDashboardBillingSummary {
  /** Faturas integralmente quitadas; não representa receita recebida. */
  paid: AdminDashboardBillingMetric;
  /** Pagamentos confirmados, incluindo parcelas pagas de faturas abertas. */
  received: AdminDashboardBillingMetric;
  /** Saldo das parcelas ainda pendentes. */
  pending: AdminDashboardBillingMetric;
  /** Saldo das parcelas vencidas ainda não pagas. */
  overdue: AdminDashboardBillingMetric;
}

/** Estrutura retornada pelo painel administrativo para o mês comparado. */
export interface AdminDashboardMonthlyComparison {
  users?: {
    current: number;
    previous: number;
  };
  tenants?: {
    current: number;
    previous: number;
  };
  subscriptions?: {
    current: number;
    previous: number;
  };
  received?: {
    current: AdminDashboardBillingMetric;
    previous: AdminDashboardBillingMetric;
  };
}

/** Estrutura tipada usada pela aplicação para admin Dashboard Summary. */
export interface AdminDashboardSummary {
  users?: AdminDashboardUsersSummary;
  tenants?: AdminDashboardTenantsSummary;
  subscriptions?: AdminDashboardSubscriptionsSummary;
  billing?: AdminDashboardBillingSummary;
  monthOverMonth?: AdminDashboardMonthlyComparison;
}

/** Implementa o acesso persistente relacionado a Admin Dashboard, encapsulando consultas e comandos. */
export abstract class AdminDashboardRepository {
  /** Obtém summary conforme o contexto informado. */
  abstract getSummary(
    scope: AdminDashboardScope,
  ): Promise<AdminDashboardSummary>;
}
