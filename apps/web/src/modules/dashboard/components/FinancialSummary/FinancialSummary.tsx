/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import {
  Wallet,
  CircleDollarSign,
  CreditCard,
  Coins,
} from "@/components/icons";
import type { DashboardFinancial } from "../TenantDashboard/dashboard.types";
import { DashboardMetricCard } from "../DashboardMetricCard/DashboardMetricCard";
import styles from "../TenantDashboard/TenantDashboard.module.scss";

/** Implementa o comportamento exportado `formatCurrency` neste módulo. */
function formatCurrency(value: number, currency: string): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
  }).format(value);
}

/** Apresenta o fechamento histórico e os indicadores da competência. */
export function FinancialSummary({
  closingBalance,
  closingBalanceLoading,
  closingBalanceError,
  previousClosingBalance,
  previousClosingBalanceLoading,
  previousClosingBalanceError,
  transactionsLoading,
  transactionsError,
  paymentMethodsLoading,
  paymentMethodsError,
  previousTransactionsLoading,
  previousTransactionsError,
  previousPaymentMethodsLoading,
  previousPaymentMethodsError,
  financial,
}: {
  closingBalance: number | null;
  closingBalanceLoading: boolean;
  closingBalanceError: boolean;
  previousClosingBalance: number | null;
  previousClosingBalanceLoading: boolean;
  previousClosingBalanceError: boolean;
  transactionsLoading: boolean;
  transactionsError: boolean;
  paymentMethodsLoading: boolean;
  paymentMethodsError: boolean;
  previousTransactionsLoading: boolean;
  previousTransactionsError: boolean;
  previousPaymentMethodsLoading: boolean;
  previousPaymentMethodsError: boolean;
  financial: DashboardFinancial;
}) {
  const incomeUnavailable = transactionsLoading || transactionsError;
  const expenseUnavailable = paymentMethodsLoading || paymentMethodsError;
  const incomeTrendUnavailable =
    incomeUnavailable ||
    previousTransactionsLoading ||
    previousTransactionsError;
  const expenseTrendUnavailable =
    expenseUnavailable ||
    previousPaymentMethodsLoading ||
    previousPaymentMethodsError;
  return (
    <section
      className={styles.dashboardMetrics}
      aria-label="Indicadores financeiros"
    >
      <DashboardMetricCard
        icon={<Wallet size={20} />}
        iconClassName={styles.metricBalance}
        label="Saldo do mês anterior"
        value={
          previousClosingBalanceLoading
            ? "..."
            : previousClosingBalanceError || previousClosingBalance === null
              ? "—"
              : formatCurrency(previousClosingBalance, "BRL")
        }
        description="Fechamento da competência anterior"
        trendUnavailableText="Saldo histórico do mês anterior"
      />
      <DashboardMetricCard
        icon={<CircleDollarSign size={20} />}
        iconClassName={styles.metricIncome}
        label="Receitas do mês"
        value={
          incomeUnavailable ? "—" : formatCurrency(financial.income, "BRL")
        }
        description="Entradas registradas"
        trend={
          incomeTrendUnavailable
            ? undefined
            : {
                current: financial.income,
                previous: financial.previousIncome,
                increaseIsPositive: true,
              }
        }
        valueTone="positive"
      />
      <DashboardMetricCard
        icon={<CreditCard size={20} />}
        iconClassName={styles.metricExpense}
        label="Despesas do mês"
        value={
          expenseUnavailable ? "—" : formatCurrency(financial.expense, "BRL")
        }
        description="Despesas consolidadas"
        trend={
          expenseTrendUnavailable
            ? undefined
            : {
                current: financial.expense,
                previous: financial.previousExpense,
                increaseIsPositive: false,
              }
        }
        valueTone="negative"
      />
      <DashboardMetricCard
        icon={<Coins size={20} />}
        iconClassName={styles.metricResult}
        label="Saldo atual"
        value={
          closingBalanceLoading
            ? "..."
            : closingBalanceError || closingBalance === null
              ? "—"
              : formatCurrency(closingBalance, "BRL")
        }
        description="Fechamento da competência selecionada"
        trendUnavailableText="Saldo consolidado no fechamento do mês"
      />
    </section>
  );
}
