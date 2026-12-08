/**
 * Responsabilidade deste módulo: fornece utilitários auxiliares desta área.
 */
import type { Transaction } from "@/modules/transactions/types/transaction";
import type {
  DashboardFinancial,
  DashboardMonthData,
} from "../components/TenantDashboard/dashboard.types";

/** Implementa o comportamento exportado `sumTransactions` neste módulo. */
function sumTransactions(
  transactions: Transaction[],
  type: "INCOME" | "EXPENSE",
): number {
  return transactions
    .filter((item) => item.type === type)
    .reduce((sum, item) => sum + Number(item.amount), 0);
}

/** Implementa o comportamento exportado `monthLabel` neste módulo. */
function monthLabel(month: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00.000Z`));
}

/**
 * Calcula indicadores sem transformar consultas pendentes ou com falha
 * em valores zero. Os componentes controlam a exibição pelos estados
 * individuais de cada competência e recurso.
 */
export function calculateFinancialSummary(
  selectedMonth: string,
  monthlyData: DashboardMonthData[],
): DashboardFinancial {
  const selected = monthlyData.find((item) => item.month === selectedMonth);
  const previousMonthDate = new Date(
    Date.UTC(
      Number(selectedMonth.slice(0, 4)),
      Number(selectedMonth.slice(5, 7)) - 2,
      1,
    ),
  );
  const previousMonth = [
    previousMonthDate.getUTCFullYear(),
    String(previousMonthDate.getUTCMonth() + 1).padStart(2, "0"),
  ].join("-");
  const previous = monthlyData.find((item) => item.month === previousMonth);

  const income = selected?.transactions
    ? sumTransactions(selected.transactions, "INCOME")
    : 0;
  const expense = selected?.paymentMethodsSummary
    ? Number(selected.paymentMethodsSummary.totalAmount)
    : 0;
  const previousIncome = previous?.transactions
    ? sumTransactions(previous.transactions, "INCOME")
    : 0;
  const previousExpense = previous?.paymentMethodsSummary
    ? Number(previous.paymentMethodsSummary.totalAmount)
    : 0;

  const chart = monthlyData.map((item) => ({
    month: monthLabel(item.month),
    receitas: item.transactions
      ? sumTransactions(item.transactions, "INCOME")
      : null,
    despesas: item.paymentMethodsSummary
      ? Number(item.paymentMethodsSummary.totalAmount)
      : null,
  }));

  const recent = [...(selected?.transactions ?? [])]
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
    )
    .slice(0, 6);

  return { income, expense, previousIncome, previousExpense, chart, recent };
}

/**
 * Agrupa somente despesas convencionais por categoria.
 * Liquidações e parcelas de cartão permanecem no resumo consolidado
 * de formas de pagamento, sem serem duplicadas neste agrupamento.
 */
export function calculateCategoryExpenses(
  transactions: Transaction[],
  categoryNames: Record<string, string>,
): Array<{ name: string; value: number }> {
  const totals = new Map<string, number>();

  for (const transaction of transactions) {
    if (transaction.type !== "EXPENSE") continue;

    const name = categoryNames[transaction.categoryId] ?? "Sem categoria";
    totals.set(name, (totals.get(name) ?? 0) + Number(transaction.amount));
  }

  return [...totals.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}
