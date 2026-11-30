import { useEffect, useState } from "react";

import { useTenantStore } from "@/modules/tenant/stores";
import { transactionsService } from "@/modules/transactions/services/transactions.service";
import type { Transaction } from "@/modules/transactions/types/transaction";
import type { PaymentMethodsSummary } from "@/modules/transactions/types/payment-method-summary";

/**
 * Carrega as transações e o resumo consolidado de despesas do Espaço ativo.
 *
 * O resumo da API é a referência única para o total mensal, pois reúne
 * despesas comuns, liquidações e parcelas de cartão sem duplicar faturas.
 * Respostas de outro Espaço são descartadas.
 */
export function useDashboardTransactions(tenantId: string | null) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [paymentMethodsSummary, setPaymentMethodsSummary] =
    useState<PaymentMethodsSummary | null>(null);
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [transactionsError, setTransactionsError] = useState(false);
  const [paymentMethodsError, setPaymentMethodsError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    setTransactions([]);
    setPaymentMethodsSummary(null);
    setTransactionsError(false);
    setPaymentMethodsError(false);
    setTransactionsLoading(Boolean(tenantId));

    if (!tenantId) {
      return () => {
        cancelled = true;
      };
    }

    const isCurrentTenant = () =>
      !cancelled &&
      useTenantStore.getState().activeTenantId === tenantId;

    Promise.all([
      transactionsService.list()
        .then((items) => {
          if (isCurrentTenant()) setTransactions(items);
        })
        .catch(() => {
          if (isCurrentTenant()) setTransactionsError(true);
        }),

      transactionsService.getPaymentMethodsSummary()
        .then((summary) => {
          if (isCurrentTenant()) setPaymentMethodsSummary(summary);
        })
        .catch(() => {
          if (isCurrentTenant()) setPaymentMethodsError(true);
        }),
    ]).finally(() => {
      if (isCurrentTenant()) setTransactionsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [tenantId]);

  return {
    transactions,
    paymentMethodsSummary,
    transactionsLoading,
    transactionsError,
    paymentMethodsError,
  };
}
