/**
 * Responsabilidade deste módulo: encapsula a lógica reutilizável de estado e integração desta área.
 */
import { useEffect, useState } from "react";

import { useTenantStore } from "@/modules/tenant/stores";
import { transactionsService } from "@/modules/transactions/services/transactions.service";
import type { MonthlyClosingBalance } from "@/modules/transactions/services/transactions.service";
import type { DashboardMonthData } from "../components/TenantDashboard/dashboard.types";

/** Define o contrato de dados usado por `DashboardRequestState`. */
interface DashboardRequestState {
  requestKey: string;
  monthlyData: DashboardMonthData[];
  closingBalance: MonthlyClosingBalance | null;
  closingBalanceLoading: boolean;
  closingBalanceError: boolean;
  previousClosingBalance: MonthlyClosingBalance | null;
  previousClosingBalanceLoading: boolean;
  previousClosingBalanceError: boolean;
}

/** Implementa o comportamento exportado `getPreviousMonths` neste módulo. */
function getPreviousMonths(selectedMonth: string, count: number): string[] {
  const [year, month] = selectedMonth.split("-").map(Number);

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1 - (count - 1 - index), 1));
    return [
      date.getUTCFullYear(),
      String(date.getUTCMonth() + 1).padStart(2, "0"),
    ].join("-");
  });
}

/** Implementa o comportamento exportado `createEmptyMonth` neste módulo. */
function createEmptyMonth(month: string): DashboardMonthData {
  return {
    month,
    transactions: null,
    paymentMethodsSummary: null,
    transactionsError: false,
    paymentMethodsError: false,
  };
}

/**
 * Cria o estado inicial de uma competência quando chega a primeira
 * resposta assíncrona da requisição, sem atualizar estado no corpo do effect.
 */
function createRequestState(
  requestKey: string,
  months: string[],
): DashboardRequestState {
  return {
    requestKey,
    monthlyData: months.map(createEmptyMonth),
    closingBalance: null,
    closingBalanceLoading: true,
    closingBalanceError: false,
    previousClosingBalance: null,
    previousClosingBalanceLoading: true,
    previousClosingBalanceError: false,
  };
}

/**
 * Carrega transações e resumos de pagamento de forma independente
 * para cada competência. Uma falha não descarta o resultado da outra
 * consulta nem os dados obtidos nos demais meses.
 */
export function useDashboardTransactions(
  tenantId: string | null,
  selectedMonth: string,
) {
  const requestKey = tenantId ? `${tenantId}:${selectedMonth}` : "";

  const [requestState, setRequestState] = useState<DashboardRequestState>({
    requestKey: "",
    monthlyData: [],
    closingBalance: null,
    closingBalanceLoading: false,
    closingBalanceError: false,
    previousClosingBalance: null,
    previousClosingBalanceLoading: false,
    previousClosingBalanceError: false,
  });

  useEffect(() => {
    if (!tenantId) return;

    let cancelled = false;
    const months = getPreviousMonths(selectedMonth, 6);

    /** Ignora respostas de requisições associadas a outro tenant ou ciclo cancelado. */
    const isCurrentRequest = () =>
      !cancelled && useTenantStore.getState().activeTenantId === tenantId;

    /** Atualiza somente o mês correspondente à resposta assíncrona recebida. */
    const updateMonth = (
      month: string,
      changes: Partial<DashboardMonthData>,
    ) => {
      if (!isCurrentRequest()) return;

      setRequestState((current) => {
        const base =
          current.requestKey === requestKey
            ? current
            : createRequestState(requestKey, months);

        return {
          ...base,
          monthlyData: base.monthlyData.map((item) =>
            item.month === month ? { ...item, ...changes } : item,
          ),
        };
      });
    };

    for (const month of months) {
      transactionsService
        .list(undefined, month)
        .then((transactions) => {
          updateMonth(month, { transactions, transactionsError: false });
        })
        .catch(() => {
          updateMonth(month, { transactions: null, transactionsError: true });
        });

      transactionsService
        .getPaymentMethodsSummary(month)
        .then((paymentMethodsSummary) => {
          updateMonth(month, {
            paymentMethodsSummary,
            paymentMethodsError: false,
          });
        })
        .catch(() => {
          updateMonth(month, {
            paymentMethodsSummary: null,
            paymentMethodsError: true,
          });
        });
    }

    // A lista inclui a competência selecionada; o primeiro item é o mês anterior.
    const previousClosingMonth = getPreviousMonths(selectedMonth, 2)[0];

    /**
     * Os dois saldos são consultados no ledger, sem recalcular
     * o fechamento a partir das receitas e despesas do dashboard.
     */
    const loadClosingBalance = (
      month: string,
      target: "current" | "previous",
    ) => {
      transactionsService
        .getMonthlyClosingBalance(month)
        .then((closingBalance) => {
          if (!isCurrentRequest()) return;

          setRequestState((current) => {
            const base =
              current.requestKey === requestKey
                ? current
                : createRequestState(requestKey, months);

            return target === "current"
              ? {
                  ...base,
                  closingBalance,
                  closingBalanceLoading: false,
                  closingBalanceError: false,
                }
              : {
                  ...base,
                  previousClosingBalance: closingBalance,
                  previousClosingBalanceLoading: false,
                  previousClosingBalanceError: false,
                };
          });
        })
        .catch(() => {
          if (!isCurrentRequest()) return;

          setRequestState((current) => {
            const base =
              current.requestKey === requestKey
                ? current
                : createRequestState(requestKey, months);

            return target === "current"
              ? {
                  ...base,
                  closingBalance: null,
                  closingBalanceLoading: false,
                  closingBalanceError: true,
                }
              : {
                  ...base,
                  previousClosingBalance: null,
                  previousClosingBalanceLoading: false,
                  previousClosingBalanceError: true,
                };
          });
        });
    };

    loadClosingBalance(selectedMonth, "current");
    loadClosingBalance(previousClosingMonth, "previous");

    return () => {
      cancelled = true;
    };
  }, [tenantId, selectedMonth, requestKey]);

  const current =
    tenantId && requestState.requestKey === requestKey ? requestState : null;

  const monthlyData = current?.monthlyData ?? [];
  const selected = monthlyData.find((item) => item.month === selectedMonth);

  const [year, month] = selectedMonth.split("-").map(Number);
  const previousDate = new Date(Date.UTC(year, month - 2, 1));
  const previousMonth = [
    previousDate.getUTCFullYear(),
    String(previousDate.getUTCMonth() + 1).padStart(2, "0"),
  ].join("-");
  const previous = monthlyData.find((item) => item.month === previousMonth);

  const transactionsLoading = Boolean(
    tenantId &&
    (!selected ||
      (selected.transactions === null && !selected.transactionsError)),
  );
  const paymentMethodsLoading = Boolean(
    tenantId &&
    (!selected ||
      (selected.paymentMethodsSummary === null &&
        !selected.paymentMethodsError)),
  );

  const previousTransactionsLoading = Boolean(
    tenantId &&
    (!previous ||
      (previous.transactions === null && !previous.transactionsError)),
  );
  const previousPaymentMethodsLoading = Boolean(
    tenantId &&
    (!previous ||
      (previous.paymentMethodsSummary === null &&
        !previous.paymentMethodsError)),
  );

  return {
    transactions: selected?.transactions ?? [],
    paymentMethodsSummary: selected?.paymentMethodsSummary ?? null,
    monthlyData,
    closingBalance: current?.closingBalance ?? null,
    closingBalanceLoading: tenantId
      ? (current?.closingBalanceLoading ?? true)
      : false,
    closingBalanceError: current?.closingBalanceError ?? false,
    previousClosingBalance: current?.previousClosingBalance ?? null,
    previousClosingBalanceLoading: tenantId
      ? (current?.previousClosingBalanceLoading ?? true)
      : false,
    previousClosingBalanceError: current?.previousClosingBalanceError ?? false,

    transactionsLoading,
    transactionsError: selected?.transactionsError ?? false,
    paymentMethodsLoading,
    paymentMethodsError: selected?.paymentMethodsError ?? false,

    previousTransactionsLoading,
    previousTransactionsError: previous?.transactionsError ?? false,
    previousPaymentMethodsLoading,
    previousPaymentMethodsError: previous?.paymentMethodsError ?? false,

    chartLoading: tenantId
      ? monthlyData.length === 0 ||
        monthlyData.some(
          (item) =>
            (item.transactions === null && !item.transactionsError) ||
            (item.paymentMethodsSummary === null && !item.paymentMethodsError),
        )
      : false,
    chartError: monthlyData.some(
      (item) => item.transactionsError || item.paymentMethodsError,
    ),
  };
}
