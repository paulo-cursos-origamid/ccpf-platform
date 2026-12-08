/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
"use client";

import { useEffect, useMemo, useState } from "react";

import { Pagination } from "@/components/ui/navigation";
import { useTenantStore } from "@/modules/tenant/stores";
import { transactionsService } from "@/modules/transactions/services/transactions.service";
import type { FinancialHistoryItem } from "@/modules/transactions/types/financial-history";
import {
  AccountStatus,
  type Account,
} from "@/modules/accounts/types";

import styles from "./AccountTransactions.module.scss";

/** Define o tipo de dados usado por `MovementFilter`. */
type MovementFilter = "ALL" | "INCOME" | "EXPENSE" | "TRANSFER";

const PAGE_SIZE = 10;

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

  const [items, setItems] = useState<FinancialHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState("ALL");
  const [movement, setMovement] = useState<MovementFilter>("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let active = true;

    setItems([]);
    setError(false);
    setCurrentPage(1);

    if (!activeTenantId) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);

    transactionsService.listFinancialHistory()
      .then((result) => {
        if (
          active &&
          useTenantStore.getState().activeTenantId === activeTenantId
        ) {
          setItems(result);
        }
      })
      .catch(() => {
        if (
          active &&
          useTenantStore.getState().activeTenantId === activeTenantId
        ) {
          setError(true);
        }
      })
      .finally(() => {
        if (
          active &&
          useTenantStore.getState().activeTenantId === activeTenantId
        ) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [activeTenantId]);

  // Reinicia a paginação sempre que os filtros forem alterados.
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedAccount, movement, startDate, endDate]);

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
        item.toAccountId === selectedAccount;

      const matchesMovement =
        movement === "ALL" || item.direction === movement;

      const itemDate = new Date(item.date).getTime();
      const afterStart =
        !startDate || itemDate >= new Date(`${startDate}T00:00:00`).getTime();
      const beforeEnd =
        !endDate || itemDate <= new Date(`${endDate}T23:59:59.999`).getTime();

      return belongsToAccount && matchesMovement && afterStart && beforeEnd;
    });
  }, [items, selectedAccount, movement, startDate, endDate]);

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
          onClick={() => setSelectedAccount("ALL")}
        >
          Todas
        </button>

        {activeAccounts.map((account) => (
          <button
            key={account.id}
            type="button"
            className={`${styles.accountFilter} ${selectedAccount === account.id ? styles.selected : ""}`}
            aria-pressed={selectedAccount === account.id}
            onClick={() => setSelectedAccount(account.id)}
          >
            {account.name}
          </button>
        ))}
      </div>

      <div className={styles.filters}>
        <label className={styles.filterField}>
          <span>Tipo</span>
          <select
            value={movement}
            onChange={(event) => setMovement(event.target.value as MovementFilter)}
          >
            <option value="ALL">Todos</option>
            <option value="INCOME">Entradas</option>
            <option value="EXPENSE">Saídas</option>
            <option value="TRANSFER">Transferências</option>
          </select>
        </label>

        <label className={styles.filterField}>
          <span>De</span>
          <input
            type="date"
            value={startDate}
            max={endDate || undefined}
            onChange={(event) => setStartDate(event.target.value)}
          />
        </label>

        <label className={styles.filterField}>
          <span>Até</span>
          <input
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </label>

        <button
          type="button"
          className={styles.clearButton}
          onClick={() => {
            setSelectedAccount("ALL");
            setMovement("ALL");
            setStartDate("");
            setEndDate("");
          }}
        >
          Limpar filtros
        </button>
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
                  <tr key={`${item.operationType}-${item.id}`}>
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
    </section>
  );
}
