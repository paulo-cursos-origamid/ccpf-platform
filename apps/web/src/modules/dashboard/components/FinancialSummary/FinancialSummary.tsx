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
  const resultUnavailable = incomeUnavailable || expenseUnavailable;

  const incomeTrendUnavailable =
    incomeUnavailable ||
    previousTransactionsLoading ||
    previousTransactionsError;
  const expenseTrendUnavailable =
    expenseUnavailable ||
    previousPaymentMethodsLoading ||
    previousPaymentMethodsError;
  const resultTrendUnavailable =
    incomeTrendUnavailable || expenseTrendUnavailable;

  return (
    <section className={styles.dashboardMetrics} aria-label="Indicadores financeiros">
      <DashboardMetricCard
        icon={<Wallet size={20} />}
        iconClassName={styles.metricBalance}
        label="Saldo no fechamento"
        value={
          closingBalanceLoading
            ? "..."
            : closingBalanceError || closingBalance === null
              ? "—"
              : formatCurrency(closingBalance, "BRL")
        }
        description="Saldo acumulado até o fim do mês"
        trendUnavailableText="Saldo histórico da competência"
      />
      <DashboardMetricCard
        icon={<CircleDollarSign size={20} />}
        iconClassName={styles.metricIncome}
        label="Receitas do mês"
        value={incomeUnavailable ? "—" : formatCurrency(financial.income, "BRL")}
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
        value={expenseUnavailable ? "—" : formatCurrency(financial.expense, "BRL")}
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
        label="Resultado do mês"
        value={
          resultUnavailable
            ? "—"
            : formatCurrency(financial.income - financial.expense, "BRL")
        }
        description="Receitas menos despesas"
        trend={
          resultTrendUnavailable
            ? undefined
            : {
                current: financial.income - financial.expense,
                previous: financial.previousIncome - financial.previousExpense,
                increaseIsPositive: true,
              }
        }
      />
    </section>
  );
}
