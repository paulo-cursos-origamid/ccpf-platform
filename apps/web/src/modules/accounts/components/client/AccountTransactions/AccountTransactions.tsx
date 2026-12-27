/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
"use client";

import { useEffect, useMemo, useState } from "react";

import { Pagination } from "@/components/ui/navigation";
import { useTenantStore } from "@/modules/tenant/stores";
import { transactionsService } from "@/modules/transactions/services/transactions.service";
import { TransactionDetailsModal } from "@/modules/transactions/components/client/TransactionDetailsModal/TransactionDetailsModal";
import {
  FINANCIAL_PAYMENT_METHOD_OPTIONS,
  type FinancialHistoryItem,
  type FinancialOperationSelection,
} from "@/modules/transactions/types/financial-history";
import {
  AccountStatus,
  type Account,
} from "@/modules/accounts/types";

import styles from "./AccountTransactions.module.scss";

/** Define o tipo de dados usado por `MovementFilter`. */
type MovementFilter = "ALL" | "INCOME" | "EXPENSE" | "TRANSFER";

const PAGE_SIZE = 10;
const EMPTY_ACCOUNT_HISTORY: FinancialHistoryItem[] = [];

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

/** Implementa o comportamento exportado `formatDate` neste módulo. */
function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR").format(new Date(value));
}

/** Implementa o comportamento exportado `formatAmount` neste módulo. */
function formatAmount(value: number | string) {
  return MONEY.format(Number(value));
}

/** Implementa o comportamento exportado `getMovementLabel` neste módulo. */
function getMovementLabel(item: FinancialHistoryItem) {
  if (item.operationType === "TRANSFER") return "Transferência";
  if (item.operationType === "CREDIT_CARD_INVOICE_PAYMENT") return "Pagamento de fatura";
  return item.direction === "INCOME" ? "Entrada" : "Saída";
}

/** Implementa o comportamento exportado `getAccountLabel` neste módulo. */
function getAccountLabel(item: FinancialHistoryItem) {
  if (item.operationType === "TRANSFER") {
    return `${item.fromAccountName ?? "—"} → ${item.toAccountName ?? "—"}`;
  }

  return item.accountName ?? "—";
}

/** Define o contrato de dados usado por `AccountTransactionsProps`. */
interface AccountTransactionsProps {
  accounts: Account[];
}

/** Componente React `AccountTransactions` que renderiza a interface responsável por esta parte da tela. */
export function AccountTransactions({ accounts }: AccountTransactionsProps) {
  const activeTenantId = useTenantStore((state) => state.activeTenantId);

  const [historyState, setHistoryState] = useState<{
    tenantId: string;
    status: "success" | "error";
    items: FinancialHistoryItem[];
  } | null>(null);

  // Uma resposta só pode ser exibida no Espaço que originou a consulta.
  const currentHistory =
    historyState?.tenantId === activeTenantId ? historyState : null;

  const items =
    currentHistory?.status === "success"
      ? currentHistory.items
      : EMPTY_ACCOUNT_HISTORY;

  const loading = Boolean(activeTenantId) && currentHistory === null;
  const error = currentHistory?.status === "error";

  const [selectedAccount, setSelectedAccount] = useState("ALL");
  const [movement, setMovement] = useState<MovementFilter>("ALL");
  const [paymentMethod, setPaymentMethod] = useState<
    "ALL" | (typeof FINANCIAL_PAYMENT_METHOD_OPTIONS)[number]["value"]
  >("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOperation, setSelectedOperation] = useState<FinancialOperationSelection | null>(null);

  useEffect(() => {
    if (!activeTenantId) return;

    let active = true;
    const requestedTenantId = activeTenantId;

    transactionsService.listFinancialHistory()
      .then((result) => {
        if (
          active &&
          useTenantStore.getState().activeTenantId === requestedTenantId
        ) {
          setHistoryState({
            tenantId: requestedTenantId,
            status: "success",
            items: result,
          });
        }
      })
      .catch(() => {
        if (
          active &&
          useTenantStore.getState().activeTenantId === requestedTenantId
        ) {
          setHistoryState({
            tenantId: requestedTenantId,
            status: "error",
            items: [],
          });
        }
      });

    return () => {
      active = false;
    };
  }, [activeTenantId]);

  const activeAccounts = useMemo(
    () => accounts.filter((account) => account.status === AccountStatus.ACTIVE),
    [accounts],
  );

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const belongsToAccount =
        selectedAccount === "ALL" ||
        item.accountId === selectedAccount ||
        item.fromAccountId === selectedAccount ||
        item.toAccountId === selectedAccount ||
        (item.payments ?? []).some(
          (payment) => payment.accountId === selectedAccount,
        );

      const matchesMovement =
        movement === "ALL" || item.direction === movement;

      // Em pagamentos compostos, basta uma das parcelas usar o meio selecionado.
      const matchesPaymentMethod =
        paymentMethod === "ALL" ||
        (item.payments ?? []).some(
          (payment) => payment.paymentMethod === paymentMethod,
        );

      const itemDate = new Date(item.date).getTime();
      const afterStart =
        !startDate || itemDate >= new Date(`${startDate}T00:00:00`).getTime();
      const beforeEnd =
        !endDate || itemDate <= new Date(`${endDate}T23:59:59.999`).getTime();

      return belongsToAccount && matchesMovement && matchesPaymentMethod && afterStart && beforeEnd;
    });
  }, [items, selectedAccount, movement, paymentMethod, startDate, endDate]);

  const totalPages = Math.ceil(filteredItems.length / PAGE_SIZE);
  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));

  const paginatedItems = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredItems.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredItems, safeCurrentPage]);

  return (
    <section className={styles.container}>
      <header className={styles.header}>
        <div>
          <h2 className={styles.title}>Movimentações</h2>
          <p className={styles.description}>
            Consulte o histórico financeiro das suas contas.
          </p>
        </div>

        <span className={styles.total}>
          {filteredItems.length} movimentação{filteredItems.length !== 1 ? "ões" : ""}
        </span>
      </header>

      <div className={styles.accountFilters} aria-label="Filtrar por conta">
        <button
          type="button"
          className={`${styles.accountFilter} ${selectedAccount === "ALL" ? styles.selected : ""}`}
          aria-pressed={selectedAccount === "ALL"}
          onClick={() => {
            setSelectedAccount("ALL");
            setCurrentPage(1);
          }}
        >
          Todas
        </button>

        {activeAccounts.map((account) => (
          <button
            key={account.id}
            type="button"
            className={`${styles.accountFilter} ${selectedAccount === account.id ? styles.selected : ""}`}
            aria-pressed={selectedAccount === account.id}
            onClick={() => {
              setSelectedAccount(account.id);
              setCurrentPage(1);
            }}
          >
            {account.name}
          </button>
        ))}
      </div>

      <div className={styles.filters}>
        <section className={`${styles.filterGroup} ${styles.movementGroup}`}>
          <h3 className={styles.filterGroupTitle}>Movimentação e pagamento</h3>
          <div className={styles.filterControls}>
            <label className={styles.filterField}>
              <span>Tipo de movimentação</span>
              <select
                value={movement}
                onChange={(event) => {
                  setMovement(event.target.value as MovementFilter);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Todos os tipos</option>
                <option value="INCOME">Entradas</option>
                <option value="EXPENSE">Saídas</option>
                <option value="TRANSFER">Transferências</option>
              </select>
            </label>

            <label className={styles.filterField}>
              <span>Meio de pagamento</span>
              <select
                value={paymentMethod}
                onChange={(event) => {
                  setPaymentMethod(event.target.value as typeof paymentMethod);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Todos os meios</option>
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
                value={startDate}
                max={endDate || undefined}
                onChange={(event) => {
                  setStartDate(event.target.value);
                  setCurrentPage(1);
                }}
              />
            </label>

            <label className={styles.filterField}>
              <span>Data final</span>
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => {
                  setEndDate(event.target.value);
                  setCurrentPage(1);
                }}
              />
            </label>
          </div>
        </section>

        <section className={`${styles.filterGroup} ${styles.filterActionsGroup}`}>
          <h3 className={styles.filterGroupTitle}>Ações</h3>
          <div className={styles.filterControls}>
            <button
              type="button"
              className={styles.clearButton}
              onClick={() => {
                setSelectedAccount("ALL");
                setMovement("ALL");
                setPaymentMethod("ALL");
                setStartDate("");
                setEndDate("");
                setCurrentPage(1);
              }}
            >
              Limpar filtros
            </button>
          </div>
        </section>
      </div>

      {loading ? (
        <div className={styles.message}>Carregando movimentações...</div>
      ) : error ? (
        <div className={styles.message} role="alert">
          Não foi possível carregar as movimentações.
        </div>
      ) : filteredItems.length === 0 ? (
        <div className={styles.message}>
          Nenhuma movimentação encontrada para os filtros selecionados.
        </div>
      ) : (
        <>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Movimentação</th>
                  <th>Conta</th>
                  <th>Categoria</th>
                  <th>Situação</th>
                  <th className={styles.amountHeader}>Valor</th>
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
                      <strong>{item.title}</strong>
                      {item.originDescription && (
                        <span className={styles.secondary}>
                          {item.originDescription}
                        </span>
                      )}
                    </td>
                    <td>{getAccountLabel(item)}</td>
                    <td>{item.categoryName ?? "—"}</td>
                    <td>
                      <span className={item.status === "REVERSED" ? styles.reversed : styles.completed}>
                        {item.status === "REVERSED" ? "Estornada" : "Concluída"}
                      </span>
                    </td>
                    <td className={`${styles.amount} ${item.direction === "INCOME" ? styles.income : item.direction === "EXPENSE" ? styles.expense : ""}`}>
                      <span className={styles.secondary}>{getMovementLabel(item)}</span>
                      {formatAmount(item.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={safeCurrentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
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
