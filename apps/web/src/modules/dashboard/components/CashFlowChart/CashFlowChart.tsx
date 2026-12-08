/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardFinancial } from "../TenantDashboard/dashboard.types";
import styles from "../TenantDashboard/TenantDashboard.module.scss";

/** Implementa o comportamento exportado `formatCurrency` neste módulo. */
function formatCurrency(value: number, currency: string): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
  }).format(value);
}

/**
 * Apresenta os dados disponíveis de receitas e despesas.
 * Valores ausentes permanecem nulos para não representar falhas como zero.
 */
export function CashFlowChart({
  loading,
  hasErrors,
  financial,
}: {
  loading: boolean;
  hasErrors: boolean;
  financial: DashboardFinancial;
}) {
  const chartData = financial.chart.map((item) => ({
    ...item,
    saldo:
      item.receitas !== null && item.despesas !== null
        ? item.receitas - item.despesas
        : null,
  }));

  return (
    <section className={styles.dashboardPanel}>
      <div className={styles.dashboardPanelHeading}>
        <div>
          <h2>Fluxo de caixa</h2>
          <p>Receitas e despesas dos seis meses até a competência selecionada</p>
        </div>
      </div>

      {loading ? (
        <p className={styles.dashboardEmpty}>Carregando gráfico...</p>
      ) : chartData.length === 0 ? (
        <p className={styles.dashboardEmpty}>Não há dados disponíveis para o gráfico.</p>
      ) : (
        <>
          {hasErrors && (
            <p className={styles.dashboardEmpty}>
              Alguns meses não puderam ser carregados. O gráfico apresenta os dados disponíveis.
            </p>
          )}
          <div className={styles.dashboardChart}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData}>
                <CartesianGrid
                  stroke="var(--border-secondary)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={55}
                />
                <Tooltip
                  formatter={(value) =>
                    value === null || value === undefined
                      ? "Indisponível"
                      : formatCurrency(Number(value), "BRL")
                  }
                  contentStyle={{
                    background: "var(--surface-secondary)",
                    border: "1px solid var(--border-primary)",
                    borderRadius: 10,
                    color: "var(--text-primary)",
                  }}
                />
                <Legend />
                <Bar
                  dataKey="receitas"
                  name="Receitas"
                  fill="#10b981"
                  radius={[3, 3, 0, 0]}
                />
                <Bar
                  dataKey="despesas"
                  name="Despesas"
                  fill="#ef4444"
                  radius={[3, 3, 0, 0]}
                />
                <Line
                  type="monotone"
                  dataKey="saldo"
                  name="Resultado"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#3b82f6" }}
                  connectNulls={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </section>
  );
}
