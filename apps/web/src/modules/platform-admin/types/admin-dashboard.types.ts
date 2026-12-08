/**
 * Contratos do dashboard administrativo da plataforma.
 *
 * Responsabilidade:
 * - Representar exatamente o read model retornado pelo Platform Admin.
 * - Manter o frontend desacoplado das entidades internas do backend.
 */

export interface AdminDashboardUsersSummary {
  total: number;
  active: number;
  inactive: number;
}

/** Totais de tenants exibidos no resumo administrativo. */
export interface AdminDashboardTenantsSummary {
  total: number;
  active: number;
  suspended: number;
  cancelled: number;
}

/** Totais de assinaturas agrupados por situação no dashboard administrativo. */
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

/** Define o contrato de dados usado por `AdminDashboardBillingMetric`. */
export interface AdminDashboardBillingMetric {
  count: number;
  amount: number;
}

/** Define o contrato de dados usado por `AdminDashboardBillingSummary`. */
export interface AdminDashboardBillingSummary {
  paid: AdminDashboardBillingMetric;
  received: AdminDashboardBillingMetric;
  pending: AdminDashboardBillingMetric;
  overdue: AdminDashboardBillingMetric;
}

/** Define o contrato de dados usado por `AdminDashboardSummary`. */
export interface AdminDashboardSummary {
  users?: AdminDashboardUsersSummary;
  tenants?: AdminDashboardTenantsSummary;
  subscriptions?: AdminDashboardSubscriptionsSummary;
  billing?: AdminDashboardBillingSummary;
}
