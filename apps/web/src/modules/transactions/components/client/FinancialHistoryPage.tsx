/**
 * Responsabilidade deste módulo: apresenta o histórico financeiro do Espaço,
 * incluindo pagamentos compostos, filtros e navegação entre páginas.
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import { CircleDollarSign, CreditCard, ArrowLeftRight } from "@/components/icons";
import { useTenantStore } from "@/modules/tenant/stores";
import { transactionsService } from "../../services/transactions.service";
import {
  FINANCIAL_PAYMENT_METHOD_OPTIONS,
  type FinancialHistoryItem,
  type FinancialOperationSelection,
} from "../../types/financial-history";
import { TransactionDetailsModal } from "./TransactionDetailsModal/TransactionDetailsModal";
import styles from "./FinancialHistoryPage.module.scss";

function getOperationSelection(
  item: FinancialHistoryItem,
): FinancialOperationSelection | null {
  if (item.operationType === "TRANSACTION") {
    return { operationType: "TRANSACTION", id: item.id };
  }

  if (item.operationType === "TRANSFER") {
    return { operationType: "TRANSFER", id: item.id };
  }

  if (!item.invoiceId) return null;

  return {
    operationType: "CREDIT_CARD_INVOICE_PAYMENT",
    id: item.id,
    invoiceId: item.invoiceId,
    amount: item.amount,
    date: item.date,
    accountName: item.accountName,
  };
}

const MONEY = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const PAGE_SIZE_OPTIONS = [10, 20, 50];
const EMPTY_HISTORY_ITEMS: FinancialHistoryItem[] = [];

/** Formata a data para exibição no padrão brasileiro. */
function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR").format(new Date(value));
}

/**
 * Converte o timestamp para a data civil local.
 * Isso permite comparar corretamente a data selecionada no filtro com a
 * data apresentada ao usuário, sem deslocamentos causados pelo UTC.
 */
function getLocalDateKey(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/** Apresenta o código do método de pagamento de forma legível. */
/**
 * Registros antigos podem não possuir forma de pagamento.
 * A apresentação deve tratar a ausência sem interromper a tela de histórico.
 */
function formatPaymentMethod(value?: string | null) {
  if (!value) return "Não informada";

  return value.replace(/_/g, " ");
}

export function FinancialHistoryPage() {
  const activeTenantId = useTenantStore((state) => state.activeTenantId);

  const [historyState, setHistoryState] = useState<{
    tenantId: string;
    status: "success" | "error";
    items: FinancialHistoryItem[];
  } | null>(null);

  // Dados de outro Espaço não podem aparecer durante a troca de contexto.
  const currentHistory =
    historyState?.tenantId === activeTenantId ? historyState : null;

  const items =
    currentHistory?.status === "success" ? currentHistory.items : EMPTY_HISTORY_ITEMS;

  const loading = Boolean(activeTenantId) && currentHistory === null;
  const error = currentHistory?.status === "error";

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"ALL" | "COMPLETED" | "REVERSED">("ALL");
  const [operation, setOperation] = useState<
    "ALL" | "TRANSACTION" | "TRANSFER" | "CREDIT_CARD_INVOICE_PAYMENT"
  >("ALL");

  const [paymentMethod, setPaymentMethod] = useState<
    "ALL" | (typeof FINANCIAL_PAYMENT_METHOD_OPTIONS)[number]["value"]
  >("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedOperation, setSelectedOperation] = useState<FinancialOperationSelection | null>(null);

  useEffect(() => {
    if (!activeTenantId) return;

    let active = true;

    transactionsService.listFinancialHistory()
      .then((result) => {
        if (
          active &&
          useTenantStore.getState().activeTenantId === activeTenantId
        ) {
          setHistoryState({
            tenantId: activeTenantId,
            status: "success",
            items: result,
          });
        }
      })
      .catch(() => {
        if (
          active &&
          useTenantStore.getState().activeTenantId === activeTenantId
        ) {
          setHistoryState({
            tenantId: activeTenantId,
            status: "error",
            items: [],
          });
        }
      });

    return () => {
      active = false;
    };
  }, [activeTenantId]);

  // Os indicadores respeitam o período, mas não são afetados pela pesquisa
  // textual ou pelos filtros de situação e tipo de operação.
  const summary = useMemo(() => {
    return items.reduce(
      (totals, item) => {
        if (item.status !== "COMPLETED") return totals;

        const dateKey = getLocalDateKey(item.date);

        if (dateFrom && (!dateKey || dateKey < dateFrom)) return totals;
        if (dateTo && (!dateKey || dateKey > dateTo)) return totals;

        const amount = Number(item.amount);

        if (item.direction === "INCOME") totals.income += amount;

        // O pagamento da fatura não é contado novamente como despesa:
        // as compras do cartão já foram registradas como despesas.
        if (
          item.direction === "EXPENSE" &&
          item.operationType !== "CREDIT_CARD_INVOICE_PAYMENT"
        ) {
          totals.expense += amount;
        }

        if (item.direction === "TRANSFER") totals.transfers += amount;

        return totals;
      },
      { income: 0, expense: 0, transfers: 0 },
    );
  }, [items, dateFrom, dateTo]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");

    return items.filter((item) => {
      if (status !== "ALL" && item.status !== status) return false;
      if (operation !== "ALL" && item.operationType !== operation) return false;

      // Uma operação com pagamentos compostos corresponde a cada meio usado.
      // Transferências não possuem parcelas de pagamento e não passam por este filtro.
      if (
        paymentMethod !== "ALL" &&
        !(item.payments ?? []).some(
          (payment) => payment.paymentMethod === paymentMethod,
        )
      ) {
        return false;
      }

      const dateKey = getLocalDateKey(item.date);

      if (dateFrom && (!dateKey || dateKey < dateFrom)) return false;
      if (dateTo && (!dateKey || dateKey > dateTo)) return false;

      const paymentSearch = (item.payments ?? []).flatMap((payment) => [
        payment.accountName,
        payment.paymentMethod,
      ]);

      return [
        item.title,
        item.originDescription ?? "",
        item.description ?? "",
        item.accountName ?? "",
        item.categoryName ?? "",
        item.fromAccountName ?? "",
        item.toAccountName ?? "",
        ...paymentSearch,
      ].some((value) => value.toLocaleLowerCase("pt-BR").includes(term));
    });
  }, [items, search, status, operation, paymentMethod, dateFrom, dateTo]);

  // A paginação é aplicada somente depois de todos os filtros.
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const firstItem = filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastItem = Math.min(currentPage * pageSize, filtered.length);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  return (
    <section className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Histórico</h1>
          <p className={styles.description}>
            Consulte as movimentações financeiras do Espaço ativo, incluindo operações estornadas.
          </p>
        </div>
      </header>

      <div className={styles.summary}>
        <article className={styles.summaryCard}>
          <div className={styles.summaryCardHeader}>
            <span className={`${styles.summaryIcon} ${styles.incomeIcon}`} aria-hidden="true">
              <CircleDollarSign size={20} />
            </span>
            <span className={styles.summaryLabel}>Receitas concluídas</span>
          </div>
          <strong className={styles.income}>{MONEY.format(summary.income)}</strong>
        </article>

        <article className={styles.summaryCard}>
          <div className={styles.summaryCardHeader}>
            <span className={`${styles.summaryIcon} ${styles.expenseIcon}`} aria-hidden="true">
              <CreditCard size={20} />
            </span>
            <span className={styles.summaryLabel}>Despesas concluídas</span>
          </div>
          <strong className={styles.expense}>{MONEY.format(summary.expense)}</strong>
        </article>

        <article className={styles.summaryCard}>
          <div className={styles.summaryCardHeader}>
            <span className={`${styles.summaryIcon} ${styles.resultIcon}`} aria-hidden="true">
              <ArrowLeftRight size={20} />
            </span>
            <span className={styles.summaryLabel}>Transferências concluídas</span>
          </div>
          <strong>{MONEY.format(summary.transfers)}</strong>
        </article>
      </div>

      <div className={styles.filters}>
        <section className={`${styles.filterGroup} ${styles.movementGroup}`}>
          <h3 className={styles.filterGroupTitle}>Movimentação</h3>
          <div className={styles.filterControls}>
            <label className={styles.filterField}>
              <span>Pesquisar</span>
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Descrição, conta ou categoria..."
                aria-label="Pesquisar histórico"
              />
            </label>

            <label className={styles.filterField}>
              <span>Tipo de operação</span>
              <select
                value={operation}
                onChange={(event) => {
                  setOperation(event.target.value as typeof operation);
                  setPage(1);
                }}
                aria-label="Filtrar por operação"
              >
                <option value="ALL">Todas as operações</option>
                <option value="TRANSACTION">Receitas e despesas</option>
                <option value="TRANSFER">Transferências</option>
                <option value="CREDIT_CARD_INVOICE_PAYMENT">Pagamentos de fatura</option>
              </select>
            </label>

            <label className={styles.filterField}>
              <span>Situação</span>
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as typeof status);
                  setPage(1);
                }}
                aria-label="Filtrar por situação"
              >
                <option value="ALL">Todas as situações</option>
                <option value="COMPLETED">Concluídas</option>
                <option value="REVERSED">Estornadas</option>
              </select>
            </label>
          </div>
        </section>

        <section className={styles.filterGroup}>
          <h3 className={styles.filterGroupTitle}>Pagamento</h3>
          <div className={styles.filterControls}>
            <label className={styles.filterField}>
              <span>Meio de pagamento</span>
              <select
                value={paymentMethod}
                onChange={(event) => {
                  setPaymentMethod(event.target.value as typeof paymentMethod);
                  setPage(1);
                }}
                aria-label="Filtrar por meio de pagamento"
              >
                <option value="ALL">Todos os meios de pagamento</option>
                {FINANCIAL_PAYMENT_METHOD_OPTIONS.map((method) => (
                  <option key={method.value} value={method.value}>
                    {method.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className={styles.filterGroup}>
          <h3 className={styles.filterGroupTitle}>Período</h3>
          <div className={styles.filterControls}>
            <label className={styles.filterField}>
              <span>Data inicial</span>
              <input
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(event) => {
                  setDateFrom(event.target.value);
                  setPage(1);
                }}
              />
            </label>

            <label className={styles.filterField}>
              <span>Data final</span>
              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(event) => {
                  setDateTo(event.target.value);
                  setPage(1);
                }}
              />
            </label>
          </div>
        </section>
      </div>

      {loading ? (
        <p className={styles.message}>Carregando histórico...</p>
      ) : error ? (
        <p className={styles.error}>Não foi possível carregar o histórico financeiro.</p>
      ) : filtered.length === 0 ? (
        <div className={styles.empty}>
          <h2>Nenhuma movimentação encontrada</h2>
          <p>Experimente alterar os filtros ou registrar uma movimentação.</p>
        </div>
      ) : (
        <>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Movimentação</th>
                  <th>Conta / pagamentos</th>
                  <th>Situação</th>
                  <th className={styles.amount}>Valor</th>
                </tr>
              </thead>

              <tbody>
                {paginatedItems.map((item) => (
                  <tr
                    key={`${item.operationType}-${item.id}`}
                    className={getOperationSelection(item) ? styles.clickableRow : undefined}
                    tabIndex={getOperationSelection(item) ? 0 : undefined}
                    aria-label={getOperationSelection(item) ? `Abrir detalhes de ${item.title}` : undefined}
                    aria-haspopup={getOperationSelection(item) ? "dialog" : undefined}
                    onClick={() => {
                      const operation = getOperationSelection(item);
                      if (operation) setSelectedOperation(operation);
                    }}
                    onKeyDown={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (event.key === "Enter" || event.key === " ") {
                        const operation = getOperationSelection(item);
                        if (!operation) return;
                        event.preventDefault();
                        setSelectedOperation(operation);
                      }
                    }}
                  >
                    <td>{formatDate(item.date)}</td>

                    <td>
                      <div className={styles.operation}>
                        <span
                          className={`${styles.operationIcon} ${
                            item.status === "REVERSED"
                              ? styles.operationIconReversed
                              : item.direction === "INCOME"
                                ? styles.operationIconIncome
                                : item.direction === "EXPENSE"
                                  ? styles.operationIconExpense
                                  : styles.operationIconTransfer
                          }`}
                          aria-hidden="true"
                        >
                          {item.status === "REVERSED"
                            ? "↶"
                            : item.direction === "INCOME"
                              ? "↙"
                              : item.direction === "EXPENSE"
                                ? "↗"
                                : "↔"}
                        </span>

                        <div className={styles.operationDetails}>
                          <strong>{item.title}</strong>

                          {item.originDescription && (
                            <small>{item.originDescription}</small>
                          )}

                          {item.description && item.description !== item.title && (
                            <small>{item.description}</small>
                          )}

                          {item.operationType === "TRANSFER" && (
                            <small>
                              {item.fromAccountName} → {item.toAccountName}
                            </small>
                          )}
                        </div>
                      </div>
                    </td>

                    <td>
                      {item.payments && item.payments.length > 0 ? (
                        <div className={styles.paymentList}>
                          {item.payments.map((payment, index) => (
                            <div
                              className={styles.paymentItem}
                              key={`${payment.accountId}-${payment.paymentMethod}-${index}`}
                            >
                              <strong>{payment.accountName}</strong>
                              <small>
                                {formatPaymentMethod(payment.paymentMethod)}
                                {" · "}
                                {MONEY.format(Number(payment.amount))}
                              </small>
                            </div>
                          ))}

                          {item.categoryName && (
                            <small className={styles.paymentCategory}>
                              {item.categoryName}
                            </small>
                          )}
                        </div>
                      ) : item.operationType === "TRANSFER" ? (
                        "Transferência"
                      ) : item.operationType === "CREDIT_CARD_INVOICE_PAYMENT" ? (
                        item.accountName
                      ) : (
                        [item.accountName, item.categoryName].filter(Boolean).join(" · ")
                      )}
                    </td>

                    <td>
                      <span
                        className={
                          item.status === "REVERSED"
                            ? styles.reversed
                            : styles.completed
                        }
                      >
                        {item.status === "REVERSED" ? "Estornada" : "Concluída"}
                      </span>
                    </td>

                    <td
                      className={`${styles.amount} ${
                        item.direction === "INCOME"
                          ? styles.income
                          : item.direction === "EXPENSE"
                            ? styles.expense
                            : ""
                      }`}
                    >
                      {item.direction === "INCOME"
                        ? "+"
                        : item.direction === "EXPENSE"
                          ? "−"
                          : ""}
                      {MONEY.format(Number(item.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={styles.pagination}>
            <span className={styles.paginationInfo} aria-live="polite">
              Mostrando {firstItem}–{lastItem} de {filtered.length} movimentações
            </span>

            <div className={styles.paginationActions}>
              <label className={styles.pageSize}>
                Itens por página
                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                  }}
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option value={size} key={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className={styles.paginationButton}
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
              >
                Anterior
              </button>

              <span className={styles.pageIndicator}>
                Página {currentPage} de {pageCount}
              </span>

              <button
                type="button"
                className={styles.paginationButton}
                disabled={currentPage >= pageCount}
                onClick={() => setPage(currentPage + 1)}
              >
                Próxima
              </button>
            </div>
          </div>
        </>
      )}
      <TransactionDetailsModal
        selection={selectedOperation}
        open={Boolean(selectedOperation)}
        onClose={() => setSelectedOperation(null)}
      />
    </section>
  );
}
