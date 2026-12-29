"use client";

import type { FinancialOperationSelection } from "../../types/financial-history";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleDollarSign, CreditCard, Coins } from "@/components/icons";
import { useAccounts } from "@/modules/accounts/hooks";
import { useCategories } from "@/modules/categories/hooks";
import { useTransactions } from "../../hooks/client/useTransactions";
import { useTenantStore } from "@/modules/tenant/stores";
import type { PaymentMethodsSummary } from "../../types/payment-method-summary";
import type {
  Transaction,
  TransactionType,
  Transfer,
} from "../../types/transaction";
import { transactionsService } from "../../services/transactions.service";
import { CreateTransactionModal } from "./CreateTransactionModal";
import { CreateTransferModal } from "./CreateTransferModal";
import { TransactionDetailsModal } from "./TransactionDetailsModal/TransactionDetailsModal";
import { InstallmentPlansSection } from "./InstallmentPlansSection";
import { ListCreditCardInvoices } from "@/modules/credit-cards/components/client";
import { MonthlyPaymentsSection } from "./MonthlyPaymentsSection";
import { RecurringBillsSection } from "@/modules/recurring-bills/components/RecurringBillsSection";
import styles from "./TransactionsPage.module.scss";

const MONEY = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function currentTransactionsMonth(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;

  return `${year}-${month}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR").format(new Date(value));
}

function formatTransactionsMonth(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}-01T00:00:00.000Z`));
}

// Calcula a competência anterior ou posterior sem depender do fuso local.
function shiftTransactionsMonth(value: string, offset: number): string {
  const [year, month] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + offset, 1));

  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function TransactionsPage() {
  const [type, setType] = useState<"ALL" | TransactionType>("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [initialType, setInitialType] = useState<TransactionType>("EXPENSE");
  const [transferOpen, setTransferOpen] = useState(false);
  const [commitmentTab, setCommitmentTab] = useState<
    "INSTALLMENTS" | "RECURRING" | "INVOICES"
  >("INSTALLMENTS");
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [actionError, setActionError] = useState("");
  const [actionBusyId, setActionBusyId] = useState("");
  const [selectedOperation, setSelectedOperation] = useState<FinancialOperationSelection | null>(null);
  const activeTenantId = useTenantStore((state) => state.activeTenantId);
  const [currentMonth, setCurrentMonth] = useState(currentTransactionsMonth);

  // A tabela acompanha a competência e o tipo selecionados.
  const { transactions, loading, error, loadTransactions } = useTransactions(
    type === "ALL" ? undefined : type,
    currentMonth,
  );

  // Consulta independente para que os filtros da tabela não alterem os cards.
  const {
    transactions: monthlyIncomeTransactions,
    loading: monthlyIncomeLoading,
    error: monthlyIncomeError,
    loadTransactions: loadMonthlyIncomeTransactions,
  } = useTransactions("INCOME", currentMonth);

  const [paymentMethodsSummary, setPaymentMethodsSummary] =
    useState<PaymentMethodsSummary | null>(null);
  const [paymentMethodsLoading, setPaymentMethodsLoading] = useState(true);
  const [paymentMethodsError, setPaymentMethodsError] = useState(false);

  // Reaproveita a composição mensal de despesas utilizada pelo Dashboard.
  const loadPaymentMethodsSummary = useCallback(async () => {
    await Promise.resolve();
    const tenantId = activeTenantId;

    if (!tenantId) {
      setPaymentMethodsSummary(null);
      setPaymentMethodsLoading(false);
      setPaymentMethodsError(false);
      return;
    }

    setPaymentMethodsLoading(true);
    setPaymentMethodsError(false);

    try {
      const result =
        await transactionsService.getPaymentMethodsSummary(currentMonth);

      if (useTenantStore.getState().activeTenantId === tenantId) {
        setPaymentMethodsSummary(result);
      }
    } catch {
      if (useTenantStore.getState().activeTenantId === tenantId) {
        setPaymentMethodsSummary(null);
        setPaymentMethodsError(true);
      }
    } finally {
      if (useTenantStore.getState().activeTenantId === tenantId) {
        setPaymentMethodsLoading(false);
      }
    }
  }, [activeTenantId, currentMonth]);

  useEffect(() => {
    void Promise.resolve().then(() => {
      void loadPaymentMethodsSummary();
    });
  }, [loadPaymentMethodsSummary]);
  const { accounts } = useAccounts();
  const { categories: incomeCategories } = useCategories("INCOME");
  const { categories: expenseCategories } = useCategories("EXPENSE");

  const loadTransfers = useCallback(async () => {
    await Promise.resolve();
    const tenantId = activeTenantId;

    if (!tenantId) {
      setTransfers([]);
      return;
    }

    try {
      const result = await transactionsService.listTransfers();

      if (useTenantStore.getState().activeTenantId === tenantId) {
        setTransfers(result);
      }
    } catch {
      if (useTenantStore.getState().activeTenantId === tenantId) {
        setActionError("Não foi possível carregar as transferências.");
      }
    }
  }, [activeTenantId]);

  useEffect(() => {
    void Promise.resolve().then(() => {
      void loadTransfers();
    });
  }, [loadTransfers]);

  async function handleReverseTransaction(item: Transaction) {
    if (
      !window.confirm(
        `Deseja estornar "${item.title}"? O saldo da conta será atualizado.`,
      )
    ) {
      return;
    }
    setActionError("");
    setActionBusyId(item.id);
    try {
      await transactionsService.reverseTransaction(item.id);
      await Promise.all([
        loadTransactions(),
        loadMonthlyIncomeTransactions(),
        loadPaymentMethodsSummary(),
      ]);
    } catch {
      setActionError(
        "Não foi possível estornar a transação. Verifique seu acesso e tente novamente.",
      );
    } finally {
      setActionBusyId("");
    }
  }

  async function handleReverseTransfer(item: Transfer) {
    if (
      !window.confirm(
        `Deseja estornar a transferência entre ${item.fromAccount.name} e ${item.toAccount.name}?`,
      )
    ) {
      return;
    }
    setActionError("");
    setActionBusyId(item.id);
    try {
      await transactionsService.reverseTransfer(item.id);
      await Promise.all([loadTransfers(), loadTransactions()]);
    } catch {
      setActionError(
        "Não foi possível estornar a transferência. Verifique seu acesso e tente novamente.",
      );
    } finally {
      setActionBusyId("");
    }
  }

  const filtered = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase("pt-BR");
    return transactions.filter((item) => {
      // Garante que a tabela exiba somente a competência selecionada.
      const itemMonth = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
        year: "numeric",
        month: "2-digit",
      }).format(new Date(item.date));

      if (itemMonth !== currentMonth) return false;

      const account = accounts.find((entry) => entry.id === item.accountId);
      const category = [...incomeCategories, ...expenseCategories].find(
        (entry) => entry.id === item.categoryId,
      );
      return [
        item.title,
        item.description ?? "",
        account?.name ?? "",
        category?.name ?? "",
      ].some((value) => value.toLocaleLowerCase("pt-BR").includes(normalized));
    });
  }, [transactions, search, currentMonth, accounts, incomeCategories, expenseCategories]);

  // A paginação afeta apenas a tabela; os resumos mensais usam consultas independentes.
  const PAGE_SIZE = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visiblePage = Math.min(currentPage, totalPages);
  const paginatedTransactions = useMemo(() => {
    const start = (visiblePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, visiblePage]);

  const firstVisibleTransaction =
    filtered.length === 0 ? 0 : (visiblePage - 1) * PAGE_SIZE + 1;
  const lastVisibleTransaction = Math.min(
    visiblePage * PAGE_SIZE,
    filtered.length,
  );


  const totals = useMemo(() => {
    const income = monthlyIncomeTransactions.reduce(
      (total, item) => total + Number(item.amount),
      0,
    );

    const expense = Number(paymentMethodsSummary?.totalAmount ?? 0);

    return { income, expense };
  }, [monthlyIncomeTransactions, paymentMethodsSummary]);

  const summaryUnavailable =
    monthlyIncomeLoading ||
    Boolean(monthlyIncomeError) ||
    paymentMethodsLoading ||
    paymentMethodsError;

  function handleCreated() {
    void Promise.all([
      loadTransactions(),
      loadMonthlyIncomeTransactions(),
      loadPaymentMethodsSummary(),
    ]).catch(() => undefined);
  }

  return (
    <>
      <section className={styles.container}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>Transações</h1>
            <p className={styles.description}>
              Gerencie movimentações, pagamentos e compromissos do Espaço ativo.
            </p>
          </div>
        </header>

        <div className={styles.monthSelector}>
          <span className={styles.monthLabel}>
            Competência: {formatTransactionsMonth(currentMonth)}
          </span>

          <div className={styles.monthNavigation}>
            <button
              type="button"
              className={styles.monthButton}
              onClick={() => {
                setCurrentMonth((month) => shiftTransactionsMonth(month, -1));
                setCurrentPage(1);
              }}
              aria-label="Ver mês anterior"
            >
              Anterior
            </button>

            <button
              type="button"
              className={styles.monthButton}
              onClick={() => {
                setCurrentMonth((month) => shiftTransactionsMonth(month, 1));
                setCurrentPage(1);
              }}
              aria-label="Ver próximo mês"
            >
              Próximo
            </button>
          </div>
        </div>

        <div className={styles.summary}>
          <article className={styles.summaryCard}>
            <div className={styles.summaryCardHeader}>
              <span
                className={`${styles.summaryIcon} ${styles.incomeIcon}`}
                aria-hidden="true"
              >
                <CircleDollarSign size={20} />
              </span>
              <span>Total de receitas</span>
            </div>
            <strong className={styles.income}>
              {summaryUnavailable ? "—" : MONEY.format(totals.income)}
            </strong>
          </article>
          <article className={styles.summaryCard}>
            <div className={styles.summaryCardHeader}>
              <span
                className={`${styles.summaryIcon} ${styles.expenseIcon}`}
                aria-hidden="true"
              >
                <CreditCard size={20} />
              </span>
              <span>Total de despesas</span>
            </div>
            <strong className={styles.expense}>
              {summaryUnavailable ? "—" : MONEY.format(totals.expense)}
            </strong>
          </article>
          <article className={styles.summaryCard}>
            <div className={styles.summaryCardHeader}>
              <span
                className={`${styles.summaryIcon} ${styles.resultIcon}`}
                aria-hidden="true"
              >
                <Coins size={20} />
              </span>
              <span>Resultado das movimentações</span>
            </div>
            <strong>
              {summaryUnavailable
                ? "—"
                : MONEY.format(totals.income - totals.expense)}
            </strong>
          </article>
        </div>

        {summaryUnavailable && (
          <p className={styles.description} role="status" aria-live="polite">
            Não foi possível carregar todos os totais mensais. Tente atualizar a página.
          </p>
        )}

        <MonthlyPaymentsSection />

        <section
          className={styles.choices}
          id="transaction-choices"
          aria-labelledby="choices-title"
        >
          <div>
            <h2 className={styles.choicesTitle} id="choices-title">
              Operações rápidas
            </h2>
            <p className={styles.description}>
              Selecione uma operação para registrar ou planejar movimentações.
            </p>
          </div>
          <div className={styles.choiceGrid}>
            <button
              className={styles.choiceCard}
              type="button"
              onClick={() => {
                setInitialType("INCOME");
                setModalOpen(true);
              }}
            >
              <strong>Receita</strong>
              <span>Registrar dinheiro recebido</span>
            </button>
            <button
              className={styles.choiceCard}
              type="button"
              onClick={() => {
                setInitialType("EXPENSE");
                setModalOpen(true);
              }}
            >
              <strong>Despesa</strong>
              <span>Registrar um gasto</span>
            </button>
            <button
              className={styles.choiceCard}
              type="button"
              onClick={() => setTransferOpen(true)}
            >
              <strong>Transferência</strong>
              <span>Mover valores entre contas</span>
            </button>
          </div>
        </section>

        <section
          className={styles.contentSection}
          aria-labelledby="transactions-list-title"
        >
          <header className={styles.sectionHeading}>
            <div>
              <h2 id="transactions-list-title">Movimentações</h2>
              <p>Consulte receitas e despesas registradas no Espaço.</p>
            </div>
            <span className={styles.sectionCount}>
              {filtered.length} registro(s)
            </span>
          </header>

          <div className={styles.filters}>
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Pesquisar descrição, conta ou categoria..."
              aria-label="Pesquisar transações"
            />
            <select
              value={type}
              onChange={(event) => {
                setType(event.target.value as "ALL" | TransactionType);
                setCurrentPage(1);
              }}
              aria-label="Filtrar por tipo"
            >
              <option value="ALL">Todas</option>
              <option value="INCOME">Receitas</option>
              <option value="EXPENSE">Despesas</option>
            </select>
          </div>

          {loading ? (
            <p className={styles.message}>Carregando transações...</p>
          ) : error ? (
            <p className={styles.error}>
              Não foi possível carregar as transações.
            </p>
          ) : filtered.length === 0 ? (
            <div className={styles.empty}>
              <h2>Nenhuma transação encontrada</h2>
              <p>Cadastre uma transação ou ajuste os filtros.</p>
            </div>
          ) : (
            <>
              <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Descrição</th>
                    <th>Data</th>
                    <th>Conta</th>
                    <th>Categoria</th>
                    <th>Tipo</th>
                    <th className={styles.amount}>Valor</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTransactions.map((item) => {
                    const account = accounts.find(
                      (entry) => entry.id === item.accountId,
                    );
                    const category = [
                      ...incomeCategories,
                      ...expenseCategories,
                    ].find((entry) => entry.id === item.categoryId);
                    return (
                      <tr
                        key={item.id}
                        className={styles.clickableRow}
                        tabIndex={0}
                        aria-label={`Abrir detalhes de ${item.title}`}
                        aria-haspopup="dialog"
                        onClick={() => setSelectedOperation({ operationType: "TRANSACTION", id: item.id })}
                        onKeyDown={(event) => {
                          if (event.target !== event.currentTarget) return;
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setSelectedOperation({ operationType: "TRANSACTION", id: item.id });
                          }
                        }}
                      >
                        <td>
                          <strong>{item.title}</strong>
                          {item.description && (
                            <small>{item.description}</small>
                          )}
                        </td>
                        <td>{formatDate(item.date)}</td>
                        <td>{account?.name ?? "—"}</td>
                        <td>{category?.name ?? "—"}</td>
                        <td>
                          <span
                            className={
                              item.type === "INCOME"
                                ? styles.income
                                : styles.expense
                            }
                          >
                            {item.type === "INCOME" ? "Receita" : "Despesa"}
                          </span>
                        </td>
                        <td className={styles.amount}>
                          {MONEY.format(Number(item.amount))}
                        </td>
                        <td>
                          <button
                            className={styles.reverseButton}
                            type="button"
                            disabled={actionBusyId === item.id}
                            onClick={(event) => {
                              event.stopPropagation();
                              void handleReverseTransaction(item);
                            }}
                          >
                            {actionBusyId === item.id
                              ? "Estornando..."
                              : "Estornar"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <nav className={styles.pagination} aria-label="Paginação das movimentações">
              <span className={styles.paginationInfo}>
                Exibindo {firstVisibleTransaction}–{lastVisibleTransaction} de {filtered.length} registro(s)
              </span>

              <div className={styles.paginationControls}>
                <button
                  type="button"
                  className={styles.paginationButton}
                  disabled={visiblePage <= 1}
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  aria-label="Página anterior"
                >
                  Anterior
                </button>

                <span className={styles.paginationStatus}>
                  Página {visiblePage} de {totalPages}
                </span>

                <button
                  type="button"
                  className={styles.paginationButton}
                  disabled={visiblePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  aria-label="Próxima página"
                >
                  Próxima
                </button>
              </div>
            </nav>
            </>
          )}

          {actionError && (
            <p className={styles.error} role="alert">
              {actionError}
            </p>
          )}
        </section>

        <section
          className={styles.commitments}
          aria-labelledby="commitments-title"
        >
          <header className={styles.sectionHeading}>
            <div>
              <h2 id="commitments-title">Pagamentos e compromissos</h2>
              <p>
                Gerencie compras parceladas e contas recorrentes em um só lugar.
              </p>
            </div>
          </header>

          <div
            className={styles.commitmentTabs}
            role="tablist"
            aria-label="Tipos de compromissos financeiros"
          >
            <button
              type="button"
              role="tab"
              id="installments-tab"
              aria-selected={commitmentTab === "INSTALLMENTS"}
              aria-controls="installments-panel"
              className={
                commitmentTab === "INSTALLMENTS"
                  ? styles.commitmentTabActive
                  : styles.commitmentTab
              }
              onClick={() => setCommitmentTab("INSTALLMENTS")}
            >
              Compras parceladas
            </button>

            <button
              type="button"
              role="tab"
              id="recurring-tab"
              aria-selected={commitmentTab === "RECURRING"}
              aria-controls="recurring-panel"
              className={
                commitmentTab === "RECURRING"
                  ? styles.commitmentTabActive
                  : styles.commitmentTab
              }
              onClick={() => setCommitmentTab("RECURRING")}
            >
              Contas recorrentes
            </button>

            <button
              type="button"
              role="tab"
              id="invoices-tab"
              aria-selected={commitmentTab === "INVOICES"}
              aria-controls="invoices-panel"
              className={
                commitmentTab === "INVOICES"
                  ? styles.commitmentTabActive
                  : styles.commitmentTab
              }
              onClick={() => setCommitmentTab("INVOICES")}
            >
              Faturas de cartões
            </button>
          </div>

          <div
            id="installments-panel"
            role="tabpanel"
            aria-labelledby="installments-tab"
            hidden={commitmentTab !== "INSTALLMENTS"}
          >
            <InstallmentPlansSection />
          </div>

          <div
            id="recurring-panel"
            role="tabpanel"
            aria-labelledby="recurring-tab"
            hidden={commitmentTab !== "RECURRING"}
          >
            <RecurringBillsSection
              search={search}
              onPayment={() => {
                void loadTransactions();
              }}
            />
          </div>

          <div
            id="invoices-panel"
            role="tabpanel"
            aria-labelledby="invoices-tab"
            hidden={commitmentTab !== "INVOICES"}
          >
            <ListCreditCardInvoices />
          </div>
        </section>

        <section
          className={styles.transferHistory}
          aria-labelledby="transfer-history-title"
        >
          <div className={styles.transferHeading}>
            <div>
              <h2 id="transfer-history-title">Transferências entre contas</h2>
              <p>Consulte as movimentações realizadas entre suas contas.</p>
            </div>
            <button
              type="button"
              className={styles.addButton}
              onClick={() => setTransferOpen(true)}
            >
              + Nova transferência
            </button>
          </div>
          {transfers.length === 0 ? (
            <div className={styles.empty}>
              <h2>Nenhuma transferência registrada</h2>
              <p>
                As transferências realizadas entre suas contas aparecerão aqui.
              </p>
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Descrição</th>
                    <th>Conta de origem</th>
                    <th>Conta de destino</th>
                    <th className={styles.amount}>Valor</th>
                    <th>Ações</th>
                  </tr>
                </thead>

                <tbody>
                  {transfers.map((item) => (
                    <tr
                      key={item.id}
                      className={styles.clickableRow}
                      tabIndex={0}
                      aria-label={`Abrir detalhes da transferência ${item.description || item.id}`}
                      aria-haspopup="dialog"
                      onClick={() =>
                        setSelectedOperation({ operationType: "TRANSFER", id: item.id })
                      }
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedOperation({ operationType: "TRANSFER", id: item.id });
                        }
                      }}
                    >
                      <td>{formatDate(item.createdAt)}</td>

                      <td>
                        <strong>
                          {item.description || "Transferência entre contas"}
                        </strong>
                      </td>

                      <td>{item.fromAccount.name}</td>

                      <td>{item.toAccount.name}</td>

                      <td className={styles.amount}>
                        {MONEY.format(Number(item.amount))}
                      </td>

                      <td>
                        <button
                          className={styles.reverseButton}
                          type="button"
                          disabled={actionBusyId === item.id}
                          onClick={() => void handleReverseTransfer(item)}
                        >
                          {actionBusyId === item.id
                            ? "Estornando..."
                            : "Estornar"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>

      <CreateTransactionModal
        open={modalOpen}
        initialType={initialType}
        onClose={() => setModalOpen(false)}
        onCreated={handleCreated}
      />
      <CreateTransferModal
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        onCreated={() => {
          void Promise.all([
            loadTransfers(),
            loadTransactions(),
          ]).catch(() => undefined);
        }}
      />
      <TransactionDetailsModal
        selection={selectedOperation}
        open={Boolean(selectedOperation)}
        onClose={() => setSelectedOperation(null)}
      />
    </>
  );
}
