"use client";
import { FormGrid, FormActions, FormSection } from "@/components/ui/forms";
import Link from "next/link";

/**
 * Workspace do domínio Doméstico.
 *
 * Reutiliza transações, obrigações, categorias, recorrências e cartões
 * dos módulos financeiros compartilhados. O domínio não mantém
 * armazenamento financeiro próprio.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  House,
  Receipt,
  Repeat,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Modal } from "@/components/ui/overlay/Modal";
import {
  Button,
  CurrencyInput,
  Field,
  Input,
  Select,
  Textarea,
} from "@/components/ui/forms";
import { useAccounts } from "@/modules/accounts/hooks";
import { useCategories } from "@/modules/categories/hooks/client/useCategories";
import { useTransactions } from "@/modules/transactions/hooks/client/useTransactions";
import { useFinancialObligations } from "@/modules/accounts-payable-receivable/hooks/client/useFinancialObligations";
import { financialObligationsService } from "@/modules/accounts-payable-receivable/services/financial-obligations.service";
import { transactionsService } from "@/modules/transactions/services/transactions.service";
import { recurringBillsService } from "@/modules/recurring-bills/services/recurring-bills.service";
import { CreateTransactionModal } from "@/modules/transactions/components/client/CreateTransactionModal";
import type { RecurringBill } from "@/modules/recurring-bills/types/recurring-bill";
import styles from "./DomesticWorkspace.module.scss";

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

type TabId = "overview" | "management" | "operations" | "history";

const tabs: { id: TabId; label: string }[] = [
  { id: "overview", label: "Visão geral" },
  { id: "management", label: "Gerenciamento" },
  { id: "operations", label: "Operações" },
  { id: "history", label: "Histórico" },
];

// Paleta compartilhada pelos gráficos do painel Doméstico.
const chartColors = [
  "#1266ff",
  "#7138ff",
  "#0d9488",
  "#d97706",
  "#e05252",
  "#64748b",
  "#0891b2",
  "#8b5cf6",
];

function todayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function currentMonth() {
  return todayDate().slice(0, 7);
}

function amount(value: string | number | null | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Data indisponível"
    : date.toLocaleDateString("pt-BR");
}

export function DomesticWorkspace() {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [month, setMonth] = useState(currentMonth());
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [obligationModalOpen, setObligationModalOpen] = useState(false);

  const [obligationTitle, setObligationTitle] = useState("");
  const [obligationCounterparty, setObligationCounterparty] = useState("");
  const [obligationAmount, setObligationAmount] = useState<number | null>(null);
  const [obligationDueDate, setObligationDueDate] = useState(todayDate());
  const [obligationAccountId, setObligationAccountId] = useState("");
  const [obligationCategoryId, setObligationCategoryId] = useState("");
  const [obligationDescription, setObligationDescription] = useState("");
  const [obligationSaving, setObligationSaving] = useState(false);
  const [obligationError, setObligationError] = useState("");

  const [recurringBills, setRecurringBills] = useState<RecurringBill[]>([]);
  const [recurringLoading, setRecurringLoading] = useState(true);
  const [monthlyExpenses, setMonthlyExpenses] = useState<
    { referenceMonth: string; label: string; total: number }[]
  >([]);
  const [monthlyLoading, setMonthlyLoading] = useState(false);

  const {
    transactions,
    loading: transactionsLoading,
    loadTransactions,
  } = useTransactions("EXPENSE", month, "DOMESTIC");

  const {
    categories,
    loading: categoriesLoading,
  } = useCategories("EXPENSE", "DOMESTIC");

  const { accounts } = useAccounts();

  const {
    obligations,
    summary,
    loading: obligationsLoading,
    load: loadObligations,
  } = useFinancialObligations({
    type: "PAYABLE",
    page: 1,
    limit: 100,
    domain: "DOMESTIC",
  });

  // Contas arquivadas ou inativas não podem receber novos compromissos.
  const activeAccounts = useMemo(
    () =>
      accounts.filter(
        (account) => account.status === "ACTIVE" && !account.archivedAt,
      ),
    [accounts],
  );

  const refreshRecurringBills = useCallback(async () => {
    try {
      const result = await recurringBillsService.list("DOMESTIC");
      setRecurringBills(result.filter((bill) => bill.isActive));
    } catch {
      setRecurringBills([]);
    } finally {
      setRecurringLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    // A carga inicial atualiza o estado somente após a resposta assíncrona.
    async function loadInitialRecurringBills() {
      try {
        const result = await recurringBillsService.list("DOMESTIC");

        if (active) {
          setRecurringBills(result.filter((bill) => bill.isActive));
        }
      } catch {
        if (active) {
          setRecurringBills([]);
        }
      } finally {
        if (active) {
          setRecurringLoading(false);
        }
      }
    }

    void loadInitialRecurringBills();

    return () => {
      active = false;
    };
  }, []);

  // Os cadastros do modal compartilhado disparam estes eventos após salvar.
  useEffect(() => {
    const refreshFinancialData = () => {
      void loadTransactions();
      void loadObligations();
    };

    const refreshRecurringData = () => {
      void refreshRecurringBills();
    };

    window.addEventListener(
      "ccpf:financial-data-changed",
      refreshFinancialData,
    );
    window.addEventListener(
      "ccpf:installment-plans-changed",
      refreshFinancialData,
    );
    window.addEventListener(
      "ccpf:recurring-bills-changed",
      refreshRecurringData,
    );

    return () => {
      window.removeEventListener(
        "ccpf:financial-data-changed",
        refreshFinancialData,
      );
      window.removeEventListener(
        "ccpf:installment-plans-changed",
        refreshFinancialData,
      );
      window.removeEventListener(
        "ccpf:recurring-bills-changed",
        refreshRecurringData,
      );
    };
  }, [loadTransactions, loadObligations, refreshRecurringBills]);

  const totalExpenses = useMemo(
    () =>
      transactions.reduce(
        (total, transaction) => total + amount(transaction.amount),
        0,
      ),
    [transactions],
  );

  useEffect(() => {
    let active = true;

    async function loadMonthlyExpenses() {
      const [year, monthNumber] = month.split("-").map(Number);

      if (!year || !monthNumber) return;

      const references = Array.from({ length: 6 }, (_, index) => {
        const date = new Date(year, monthNumber - 1 - (5 - index), 1);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      });

      setMonthlyLoading(true);

      try {
        const result = await Promise.all(
          references.map(async (referenceMonth) => {
            const entries = await transactionsService.list(
              "EXPENSE",
              referenceMonth,
              "DOMESTIC",
            );

            const total = entries.reduce(
              (sum, transaction) => sum + amount(transaction.amount),
              0,
            );

            const label = new Intl.DateTimeFormat("pt-BR", {
              month: "short",
            }).format(new Date(`${referenceMonth}-01T12:00:00`));

            return { referenceMonth, label, total };
          }),
        );

        if (active) setMonthlyExpenses(result);
      } catch {
        if (active) setMonthlyExpenses([]);
      } finally {
        if (active) setMonthlyLoading(false);
      }
    }

    void loadMonthlyExpenses();

    return () => {
      active = false;
    };
  }, [month]);

  const expenseByCategory = useMemo(() => {
    const grouped = new Map<string, number>();

    transactions.forEach((transaction) => {
      const category = categories.find(
        (item) => item.id === transaction.categoryId,
      );
      const name = category?.name ?? "Outra categoria";

      grouped.set(
        name,
        (grouped.get(name) ?? 0) + amount(transaction.amount),
      );
    });

    return Array.from(grouped.entries())
      .map(([name, value]) => ({ name, value }))
      .filter((item) => item.value > 0)
      .sort((left, right) => right.value - left.value);
  }, [transactions, categories]);

  const pendingObligations = useMemo(
    () =>
      obligations
        .filter(
          (item) =>
            item.status === "PENDING" ||
            item.status === "PARTIALLY_SETTLED",
        )
        .sort(
          (left, right) =>
            new Date(left.dueDate).getTime() -
            new Date(right.dueDate).getTime(),
        ),
    [obligations],
  );

  const recentTransactions = useMemo(
    () =>
      [...transactions].sort(
        (left, right) =>
          new Date(right.date).getTime() -
          new Date(left.date).getTime(),
      ),
    [transactions],
  );

  // O histórico reúne registros de despesas, compromissos e liquidações.
  // Cada evento utiliza a data e o valor retornados pelos módulos financeiros.
  const historyItems = useMemo(() => {
    const transactionEvents = transactions.map((transaction) => ({
      id: `transaction-${transaction.id}`,
      date: transaction.date,
      title: transaction.title,
      description: "Despesa registrada",
      value: amount(transaction.amount),
      type: "transaction" as const,
    }));

    const obligationEvents = obligations.flatMap((item) => {
      const createdEvent = [{
        id: `obligation-${item.id}`,
        date: item.createdAt,
        title: item.title,
        description: "Compromisso cadastrado",
        value: amount(item.amount),
        type: "obligation" as const,
      }];

      const settlementEvents = (item.settlements ?? []).map((settlement) => ({
        id: `settlement-${settlement.id}`,
        date: settlement.settledAt,
        title: item.title,
        description: "Pagamento de compromisso",
        value: amount(settlement.settledAmount),
        type: "settlement" as const,
      }));

      return [...createdEvent, ...settlementEvents];
    });

    return [...transactionEvents, ...obligationEvents]
      .filter((item) => Number.isFinite(Date.parse(item.date)))
      .sort(
        (left, right) =>
          new Date(right.date).getTime() -
          new Date(left.date).getTime(),
      );
  }, [transactions, obligations]);

  async function handleCreateObligation(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setObligationError("");

    const parsedAmount = obligationAmount ?? 0;

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setObligationError("Informe um valor válido para o compromisso.");
      return;
    }

    if (!obligationAccountId || !obligationCategoryId) {
      setObligationError("Selecione a conta e a categoria da despesa.");
      return;
    }

    setObligationSaving(true);

    try {
      await financialObligationsService.create({
        type: "PAYABLE",
        title: obligationTitle.trim(),
        amount: parsedAmount.toFixed(2),
        ...(obligationCounterparty.trim()
          ? { counterparty: obligationCounterparty.trim() }
          : {}),
        dueDate: new Date(`${obligationDueDate}T12:00:00`).toISOString(),
        accountId: obligationAccountId,
        categoryId: obligationCategoryId,
        ...(obligationDescription.trim()
          ? { description: obligationDescription.trim() }
          : {}),
      });

      setObligationTitle("");
      setObligationCounterparty("");
      setObligationAmount(null);
      setObligationDueDate(todayDate());
      setObligationAccountId("");
      setObligationCategoryId("");
      setObligationDescription("");
      setObligationModalOpen(false);

      await loadObligations();
    } catch (error) {
      setObligationError(
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível cadastrar o compromisso. Confira os dados e tente novamente.",
      );
    } finally {
      setObligationSaving(false);
    }
  }

  function closeObligationModal() {
    if (obligationSaving) return;

    setObligationModalOpen(false);
    setObligationError("");
  }

  return (
    <main className={styles.workspace}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <span className={styles.eyebrow}>DOMÍNIO FINANCEIRO</span>
          <h1>Doméstico</h1>
          <p>
            Acompanhe os gastos da casa, organize os compromissos e tenha
            controle sobre as despesas familiares.
          </p>
        </div>

        <div className={styles.headerControls}>
          <div className={styles.actions}>
            <button
              type="button"
              className={`${styles.actionButton} ${styles.primaryAction}`}
              onClick={() => setExpenseModalOpen(true)}
            >
              <Receipt size={16} />
              Nova despesa
            </button>
            <button
              type="button"
              className={`${styles.actionButton} ${styles.secondaryAction}`}
              onClick={() => {
                setObligationError("");
                setObligationTitle("");
                setObligationCounterparty("");
                setObligationAmount(null);
                setObligationDueDate(todayDate());
                setObligationAccountId("");
                setObligationCategoryId("");
                setObligationDescription("");
                setObligationModalOpen(true);
              }}
            >
              <Wallet size={16} />
              Novo compromisso
            </button>
          </div>

          <label className={styles.monthPicker}>
            <span>Período de referência</span>
            <input
              type="month"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
            />
          </label>
        </div>
      </header>

      <nav className={styles.tabs} aria-label="Seções do Doméstico">
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.id}
            className={activeTab === tab.id ? styles.activeTab : ""}
            aria-current={activeTab === tab.id ? "page" : undefined}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === "overview" ? (
        <>
          <section className={styles.metrics} aria-label="Indicadores domésticos">
            <article className={styles.metricCard}>
              <span className={styles.metricLabel}>Despesas do período</span>
              <strong>
                {transactionsLoading ? "Carregando..." : currency.format(totalExpenses)}
              </strong>
              <small>{transactions.length} despesas registradas</small>
              <span className={styles.metricIcon}>
                <Receipt size={19} />
              </span>
            </article>

            <article className={styles.metricCard}>
              <span className={styles.metricLabel}>Compromissos em aberto</span>
              <strong>
                {obligationsLoading
                  ? "Carregando..."
                  : currency.format(amount(summary.totalRemainingAmount))}
              </strong>
              <small>
                {summary.pendingCount + summary.partiallySettledCount} pendências
              </small>
              <span className={styles.metricIcon}>
                <Wallet size={19} />
              </span>
            </article>

            <article className={styles.metricCard}>
              <span className={styles.metricLabel}>Despesas em atraso</span>
              <strong>
                {obligationsLoading
                  ? "Carregando..."
                  : currency.format(amount(summary.overdueRemainingAmount))}
              </strong>
              <small>{summary.overdueCount} compromissos vencidos</small>
              <span className={styles.metricIcon}>
                <AlertTriangle size={19} />
              </span>
            </article>

            <article className={styles.metricCard}>
              <span className={styles.metricLabel}>Contas recorrentes</span>
              <strong>{recurringLoading ? "..." : recurringBills.length}</strong>
              <small>Recorrências domésticas ativas</small>
              <span className={styles.metricIcon}>
                <Repeat size={19} />
              </span>
            </article>
          </section>

          <section className={styles.overviewGrid}>
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Despesas por categoria</h2>
                  <p>Distribuição das despesas no período selecionado</p>
                </div>
                <span className={styles.countBadge}>
                  {expenseByCategory.length} categorias
                </span>
              </div>

              {transactionsLoading ? (
                <p className={styles.emptyState}>Carregando categorias...</p>
              ) : expenseByCategory.length === 0 ? (
                <p className={styles.emptyState}>
                  Ainda não existem despesas domésticas neste período.
                </p>
              ) : (
                <div className={styles.expenseChartLayout}>
                  <div className={styles.expenseChart}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={expenseByCategory}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={57}
                          outerRadius={83}
                          paddingAngle={3}
                        >
                          {expenseByCategory.map((item, index) => (
                            <Cell
                              key={item.name}
                              fill={chartColors[index % chartColors.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value) => currency.format(Number(value ?? 0))}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className={styles.expenseChartCenter}>
                      <strong>{currency.format(totalExpenses)}</strong>
                      <span>Total registrado</span>
                    </div>
                  </div>

                  <div className={styles.expenseChartLegend}>
                    {expenseByCategory.map((item, index) => (
                      <div className={styles.expenseChartLegendItem} key={item.name}>
                        <span
                          className={styles.chartLegendDot}
                          style={{
                            backgroundColor:
                              chartColors[index % chartColors.length],
                          }}
                        />
                        <span>{item.name}</span>
                        <strong>{currency.format(item.value)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>

            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Evolução das despesas</h2>
                  <p>Valores registrados nos últimos seis meses</p>
                </div>
                <span className={styles.countBadge}>6 meses</span>
              </div>

              {monthlyLoading ? (
                <p className={styles.emptyState}>Carregando evolução mensal...</p>
              ) : monthlyExpenses.length === 0 ||
                monthlyExpenses.every((item) => item.total === 0) ? (
                <p className={styles.emptyState}>
                  Ainda não há dados suficientes para apresentar a evolução.
                </p>
              ) : (
                <div className={styles.monthlyChart}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={monthlyExpenses}
                      margin={{ top: 12, right: 8, left: 4, bottom: 4 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="var(--border-secondary)"
                      />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        width={72}
                        tick={{ fill: "var(--text-secondary)", fontSize: 10 }}
                        tickFormatter={(value) =>
                          `R$ ${Number(value).toLocaleString("pt-BR")}`
                        }
                      />
                      <Tooltip
                        formatter={(value) => currency.format(Number(value ?? 0))}
                        labelFormatter={(label) => `Mês: ${label}`}
                      />
                      <Bar
                        dataKey="total"
                        name="Despesas"
                        fill="#1266ff"
                        radius={[5, 5, 0, 0]}
                        maxBarSize={42}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </article>
          </section>

          <section className={styles.overviewGrid}>
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Próximos compromissos</h2>
                  <p>Contas pendentes organizadas por vencimento</p>
                </div>
                <button
                  type="button"
                  className={styles.textAction}
                  onClick={() => setActiveTab("operations")}
                >
                  Ver todos <ArrowRight size={15} />
                </button>
              </div>

              {obligationsLoading ? (
                <p className={styles.emptyState}>Carregando compromissos...</p>
              ) : pendingObligations.length === 0 ? (
                <p className={styles.emptyState}>
                  Nenhum compromisso pendente encontrado.
                </p>
              ) : (
                <div className={styles.commitmentList}>
                  {pendingObligations.slice(0, 5).map((item) => (
                    <div className={styles.commitmentRow} key={item.id}>
                      <span className={styles.operationIcon}>
                        <CalendarDays size={17} />
                      </span>
                      <div className={styles.operationInfo}>
                        <strong>{item.title}</strong>
                        <small>
                          {item.counterparty || "Compromisso doméstico"} · Vence{" "}
                          {formatDate(item.dueDate)}
                        </small>
                      </div>
                      <strong className={styles.operationAmount}>
                        {currency.format(
                          Math.max(
                            0,
                            amount(item.amount) -
                              (item.settlements ?? []).reduce(
                                (sum, settlement) =>
                                  sum + amount(settlement.principalAmount),
                                0,
                              ),
                          ),
                        )}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </article>

            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Movimentações recentes</h2>
                  <p>Últimas despesas registradas no período</p>
                </div>
                <button
                  type="button"
                  className={styles.textAction}
                  onClick={() => setActiveTab("history")}
                >
                  Ver histórico <ArrowRight size={15} />
                </button>
              </div>

              {transactionsLoading ? (
                <p className={styles.emptyState}>Carregando movimentações...</p>
              ) : recentTransactions.length === 0 ? (
                <p className={styles.emptyState}>
                  Ainda não existem despesas neste período.
                </p>
              ) : (
                <div className={styles.operationList}>
                  {recentTransactions.slice(0, 5).map((transaction) => (
                    <div className={styles.operationRow} key={transaction.id}>
                      <span className={styles.operationIcon}>
                        <Receipt size={17} />
                      </span>
                      <div className={styles.operationInfo}>
                        <strong>{transaction.title}</strong>
                        <small>
                          {categories.find(
                            (category) => category.id === transaction.categoryId,
                          )?.name ?? "Categoria"}{" "}
                          · {formatDate(transaction.date)}
                        </small>
                      </div>
                      <strong className={styles.operationAmount}>
                        {currency.format(amount(transaction.amount))}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>

          <footer className={styles.footerNote}>
            <span>
              <House size={14} /> Dados financeiros do Espaço ativo
            </span>
            <span>Referência: {formatDate(`${month}-01T12:00:00`)}</span>
          </footer>
        </>
      ) : null}

      {activeTab === "management" ? (
        <>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Gestão financeira doméstica</h2>
                <p>Acesse os cadastros e compromissos compartilhados do Espaço.</p>
              </div>
            </div>
            <div className={styles.panelActions}>
              <Link href="/dashboard/accounts" className={styles.textAction}>
                Gerenciar contas <ArrowRight size={15} />
              </Link>
              <Link
                href="/dashboard/accounts-payable-receivable"
                className={styles.textAction}
              >
                Gerenciar compromissos <ArrowRight size={15} />
              </Link>
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Contas financeiras</h2>
                <p>Contas disponíveis para registrar e pagar despesas domésticas</p>
              </div>
              <Link href="/dashboard/accounts" className={styles.textAction}>
                Gerenciar contas <ArrowRight size={15} />
              </Link>
            </div>

            {accounts.length === 0 ? (
              <p className={styles.emptyState}>
                Nenhuma conta financeira cadastrada neste Espaço.
              </p>
            ) : (
              <div className={styles.accountGrid}>
                {accounts.map((account) => (
                  <article className={styles.accountCard} key={account.id}>
                    <div className={styles.accountTop}>
                      <span className={styles.operationIcon}>
                        <Wallet size={18} />
                      </span>
                      <span
                        className={`${styles.accountBadge} ${
                          account.status === "ACTIVE"
                            ? styles.accountActive
                            : styles.accountInactive
                        }`}
                      >
                        {account.status === "ACTIVE" ? "Ativa" : "Inativa"}
                      </span>
                    </div>
                    <h3>{account.name}</h3>
                    <p>Saldo disponível na conta</p>
                    <strong className={styles.accountBalance}>
                      {currency.format(amount(account.balance))}
                    </strong>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Categorias domésticas</h2>
                <p>Classificações utilizadas para organizar as despesas da casa</p>
              </div>
              <a href="/dashboard/categories" className={styles.textAction}>
                Gerenciar categorias <ArrowRight size={15} />
              </a>
            </div>

            {categoriesLoading ? (
              <p className={styles.emptyState}>Carregando categorias...</p>
            ) : categories.length === 0 ? (
              <p className={styles.emptyState}>
                Nenhuma categoria vinculada ao domínio Doméstico.
              </p>
            ) : (
              <div className={styles.categoryGrid}>
                {categories.map((category, index) => (
                  <div className={styles.categoryCard} key={category.id}>
                    <span
                      className={styles.categoryDot}
                      style={{
                        backgroundColor:
                          chartColors[index % chartColors.length],
                      }}
                    />
                    <span>{category.name}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}

      {activeTab === "operations" ? (
        <>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Despesas registradas</h2>
                <p>Movimentações do período selecionado</p>
              </div>
              <span className={styles.countBadge}>
                {transactions.length} registros
              </span>
            </div>

            {transactionsLoading ? (
              <p className={styles.emptyState}>Carregando despesas...</p>
            ) : transactions.length === 0 ? (
              <p className={styles.emptyState}>
                Nenhuma despesa doméstica neste período.
              </p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Descrição</th>
                      <th>Categoria</th>
                      <th>Conta</th>
                      <th>Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentTransactions.map((transaction) => (
                      <tr key={transaction.id}>
                        <td>{formatDate(transaction.date)}</td>
                        <td>
                          <strong>{transaction.title}</strong>
                        </td>
                        <td>
                          {categories.find(
                            (category) => category.id === transaction.categoryId,
                          )?.name ?? "Categoria"}
                        </td>
                        <td>
                          {accounts.find(
                            (account) => account.id === transaction.accountId,
                          )?.name ?? "Conta"}
                        </td>
                        <td className={styles.expenseAmount}>
                          {currency.format(amount(transaction.amount))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Compromissos financeiros</h2>
                <p>Obrigações domésticas e respectivos estados</p>
              </div>

              <div className={styles.panelActions}>
                <span className={styles.countBadge}>
                  {obligations.length} registros
                </span>

                <Link
                  href="/dashboard/accounts-payable-receivable"
                  className={styles.textAction}
                >
                  Gerenciar compromissos
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            {obligationsLoading ? (
              <p className={styles.emptyState}>Carregando compromissos...</p>
            ) : obligations.length === 0 ? (
              <p className={styles.emptyState}>
                Nenhum compromisso doméstico encontrado.
              </p>
            ) : (
              <div className={styles.commitmentList}>
                {obligations.map((item) => {
                  const statusLabel =
                    item.status === "SETTLED"
                      ? "Liquidado"
                      : item.status === "PARTIALLY_SETTLED"
                        ? "Parcial"
                        : item.status === "CANCELED"
                          ? "Cancelado"
                          : "Pendente";

                  const settledPrincipal = (item.settlements ?? []).reduce(
                    (sum, settlement) =>
                      sum + amount(settlement.principalAmount),
                    0,
                  );

                  return (
                    <div className={styles.commitmentRow} key={item.id}>
                      <span className={styles.operationIcon}>
                        <CalendarDays size={17} />
                      </span>
                      <div className={styles.operationInfo}>
                        <strong>{item.title}</strong>
                        <small>
                          {item.counterparty || "Sem favorecido"} ·{" "}
                          {formatDate(item.dueDate)}
                        </small>
                      </div>
                      <span
                        className={`${styles.statusBadge} ${
                          item.status === "SETTLED"
                            ? styles.statusSettled
                            : item.status === "CANCELED"
                              ? styles.statusCanceled
                              : item.status === "PARTIALLY_SETTLED"
                                ? styles.statusPartial
                                : styles.statusPending
                        }`}
                      >
                        {statusLabel}
                      </span>
                      <strong className={styles.operationAmount}>
                        {currency.format(
                          Math.max(0, amount(item.amount) - settledPrincipal),
                        )}
                      </strong>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Contas recorrentes</h2>
                <p>Despesas domésticas programadas para repetição</p>
              </div>
              <span className={styles.countBadge}>
                {recurringBills.length} ativas
              </span>
            </div>

            {recurringLoading ? (
              <p className={styles.emptyState}>Carregando recorrências...</p>
            ) : recurringBills.length === 0 ? (
              <p className={styles.emptyState}>
                Nenhuma conta recorrente doméstica ativa.
              </p>
            ) : (
              <div className={styles.commitmentList}>
                {recurringBills.map((bill) => (
                  <div className={styles.commitmentRow} key={bill.id}>
                    <span className={styles.operationIcon}>
                      <Repeat size={17} />
                    </span>
                    <div className={styles.operationInfo}>
                      <strong>{bill.title}</strong>
                      <small>
                        {bill.category.name} · Vence todo dia {bill.dueDay}
                      </small>
                    </div>
                    <strong className={styles.operationAmount}>
                      {currency.format(amount(bill.expectedAmount))}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}

      {activeTab === "history" ? (
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2>Histórico de atividades</h2>
              <p>
                Despesas, compromissos e pagamentos registrados no Doméstico
              </p>
            </div>
            <span className={styles.countBadge}>
              {historyItems.length} eventos
            </span>
          </div>

          {transactionsLoading || obligationsLoading ? (
            <p className={styles.emptyState}>Carregando histórico...</p>
          ) : historyItems.length === 0 ? (
            <p className={styles.emptyState}>
              Ainda não existem atividades para apresentar.
            </p>
          ) : (
            <div className={styles.timeline}>
              {historyItems.slice(0, 50).map((item) => (
                <article className={styles.timelineItem} key={item.id}>
                  <time>{formatDate(item.date)}</time>
                  <span className={styles.timelineMarker} />
                  <div className={styles.timelineContent}>
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.description}</p>
                    </div>
                    <strong>{currency.format(item.value)}</strong>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      <CreateTransactionModal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        onCreated={() => {
          void loadTransactions();
          void loadObligations();
        }}
        initialType="EXPENSE"
        categoryDomain="DOMESTIC"
      />

      <Modal
        open={obligationModalOpen}
        onClose={closeObligationModal}
        title="Novo compromisso doméstico"
        closeOnOverlayClick={!obligationSaving}
      >
        <form className={styles.form} onSubmit={handleCreateObligation}>
          <FormSection
              number="01"
              title="Dados do compromisso"
              description="Identifique a despesa e quem receberá o pagamento."
              variant="plain"
              className={styles.formSection}
              headerClassName={styles.sectionHeading}
            >


            <Field
              label="Descrição do compromisso"
              htmlFor="domestic-obligation-title"
              required
            >
              <Input
                id="domestic-obligation-title"
                value={obligationTitle}
                onChange={(event) => setObligationTitle(event.target.value)}
                placeholder="Ex.: Aluguel, mensalidade escolar ou condomínio"
                maxLength={160}
                required
                disabled={obligationSaving}
              />
            </Field>

            <Field
              label="Favorecido ou fornecedor"
              htmlFor="domestic-obligation-counterparty"
              helperText="Opcional. Informe a pessoa ou empresa que receberá o pagamento."
            >
              <Input
                id="domestic-obligation-counterparty"
                value={obligationCounterparty}
                onChange={(event) => setObligationCounterparty(event.target.value)}
                placeholder="Ex.: Imobiliária, escola ou companhia de energia"
                maxLength={160}
                disabled={obligationSaving}
              />
            </Field>
          </FormSection>

          <FormSection
              number="02"
              title="Valores e vencimento"
              description="Informe o valor previsto e a data em que a despesa vence."
              variant="plain"
              className={styles.formSection}
              headerClassName={styles.sectionHeading}
            >


            <FormGrid columns={2} className={styles.formGrid}>
              <Field
                label="Valor previsto (R$)"
                htmlFor="domestic-obligation-amount"
                required
              >
                <CurrencyInput
                  id="domestic-obligation-amount"
                  name="amount"
                  value={obligationAmount}
                  onChange={setObligationAmount}
                  currency="BRL"
                  placeholder="R$ 0,00"
                  disabled={obligationSaving}
                  required
                />
              </Field>

              <Field
                label="Data de vencimento"
                htmlFor="domestic-obligation-due-date"
                required
              >
                <Input
                  id="domestic-obligation-due-date"
                  type="date"
                  value={obligationDueDate}
                  onChange={(event) => setObligationDueDate(event.target.value)}
                  required
                  disabled={obligationSaving}
                />
              </Field>
            </FormGrid>
          </FormSection>

          <FormSection
              number="03"
              title="Classificação financeira"
              description="Escolha de qual conta sairá o pagamento e como classificá-lo."
              variant="plain"
              className={styles.formSection}
              headerClassName={styles.sectionHeading}
            >


            <Field
              label="Conta financeira"
              htmlFor="domestic-obligation-account"
              required
            >
              <Select
                id="domestic-obligation-account"
                value={obligationAccountId}
                onChange={(event) => setObligationAccountId(event.target.value)}
                required
                disabled={obligationSaving}
              >
                <option value="">Selecione a conta</option>
                {activeAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </Select>
            </Field>

            {activeAccounts.length === 0 && (
              <p className={styles.fieldHint}>
                Nenhuma conta ativa disponível. Cadastre ou ative uma conta
                antes de criar o compromisso.
              </p>
            )}

            <Field
              label="Categoria doméstica"
              htmlFor="domestic-obligation-category"
              required
            >
              <Select
                id="domestic-obligation-category"
                value={obligationCategoryId}
                onChange={(event) => setObligationCategoryId(event.target.value)}
                required
                disabled={obligationSaving || categoriesLoading}
              >
                <option value="">Selecione a categoria</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
          </FormSection>

          <FormSection
              number="04"
              title="Informações adicionais"
              description="Registre detalhes úteis para a consulta futura."
              variant="plain"
              className={styles.formSection}
              headerClassName={styles.sectionHeading}
            >


            <Field
              label="Observações"
              htmlFor="domestic-obligation-description"
              helperText="Campo opcional."
            >
              <Textarea
                id="domestic-obligation-description"
                value={obligationDescription}
                onChange={(event) => setObligationDescription(event.target.value)}
                rows={3}
                maxLength={2000}
                placeholder="Referência, competência, número do documento ou outros detalhes."
                disabled={obligationSaving}
              />
            </Field>
          </FormSection>

          <aside className={styles.preview} aria-live="polite">
            <div className={styles.previewHeader}>
              <div>
                <span>RESUMO</span>
                <h3>Confira o compromisso</h3>
              </div>
              <strong>{currency.format(obligationAmount ?? 0)}</strong>
            </div>

            <p className={styles.previewTitle}>
              {obligationTitle.trim() || "Descrição não preenchida"}
            </p>

            <div className={styles.previewDetails}>
              <span>
                <strong>Favorecido</strong>
                {obligationCounterparty.trim() || "Não informado"}
              </span>
              <span>
                <strong>Vencimento</strong>
                {obligationDueDate
                  ? formatDate(`${obligationDueDate}T12:00:00`)
                  : "Não informado"}
              </span>
              <span>
                <strong>Conta</strong>
                {activeAccounts.find(
                  (account) => account.id === obligationAccountId,
                )?.name ?? "Não selecionada"}
              </span>
              <span>
                <strong>Categoria</strong>
                {categories.find(
                  (category) => category.id === obligationCategoryId,
                )?.name ?? "Não selecionada"}
              </span>
            </div>
          </aside>

          {obligationError && (
            <p className={styles.formError} role="alert">
              {obligationError}
            </p>
          )}

          <FormActions className={styles.formActions}>
            <Button
              type="button"
              variant="outline"
              onClick={closeObligationModal}
              disabled={obligationSaving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={obligationSaving}
              disabled={
                obligationSaving ||
                activeAccounts.length === 0 ||
                categories.length === 0
              }
            >
              Salvar compromisso
            </Button>
          </FormActions>
        </form>
      </Modal>
    </main>
  );
}
