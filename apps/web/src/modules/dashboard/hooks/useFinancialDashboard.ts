/**
 * Responsabilidade deste módulo: encapsula a lógica reutilizável de estado e integração desta área.
 */
import { useMemo } from "react";

import { useDashboardTransactions } from "./useDashboardTransactions";
import { useDashboardAdditionalData } from "./useDashboardAdditionalData";
import {
  calculateCategoryExpenses,
  calculateFinancialSummary,
} from "../utils/dashboard-calculations";

import { ApiError } from "@/lib/http/fetcher";
import { useAccounts } from "@/modules/accounts/hooks/client/useAccounts";
import { useTenantStore } from "@/modules/tenant/stores";

/**
 * Centraliza os dados do Dashboard para a competência selecionada.
 * Contas, cartões e obrigações futuras continuam representando
 * o estado atual, sem serem filtrados pelo mês consultado.
 */
export function useFinancialDashboard(selectedMonth: string) {
  const { loading, error, loadAccounts } = useAccounts();
  const tenantId = useTenantStore((state) => state.activeTenantId);

  const dashboardData = useDashboardTransactions(tenantId, selectedMonth);
  const {
    transactions,
    paymentMethodsSummary,
    monthlyData,
    closingBalance,
    previousClosingBalance,
    previousClosingBalanceLoading,
    previousClosingBalanceError,
    transactionsLoading,
    transactionsError,
    paymentMethodsLoading,
    paymentMethodsError,
    previousTransactionsLoading,
    previousTransactionsError,
    previousPaymentMethodsLoading,
    previousPaymentMethodsError,
    closingBalanceLoading,
    closingBalanceError,
    chartLoading,
    chartError,
  } = dashboardData;

  const financial = useMemo(
    () => calculateFinancialSummary(selectedMonth, monthlyData),
    [selectedMonth, monthlyData],
  );

  const { categoryNames, upcomingPayments, installmentPaymentStatus } =
    useDashboardAdditionalData(tenantId);

  const categoryExpenses = useMemo(
    () => calculateCategoryExpenses(transactions, categoryNames),
    [transactions, categoryNames],
  );

  const categoryColors = [
    "#047857",
    "#fbb755",
    "#6366f1",
    "#38bdf8",
    "#f97373",
    "#a78bfa",
    "#14b8a6",
  ];

  const isSubscriptionBlocked =
    error instanceof ApiError &&
    error.statusCode === 403 &&
    /assinatura/i.test(error.message);

  return {
    loading,
    error,
    loadAccounts,
    isSubscriptionBlocked,
    financial,

    transactionsLoading,
    transactionsError,
    paymentMethodsLoading,
    paymentMethodsError,

    previousTransactionsLoading,
    previousTransactionsError,
    previousPaymentMethodsLoading,
    previousPaymentMethodsError,

    chartLoading,
    chartError,

    closingBalance: closingBalance?.closingBalance ?? null,
    closingBalanceLoading,
    closingBalanceError,
    previousClosingBalance: previousClosingBalance?.closingBalance ?? null,
    previousClosingBalanceLoading,
    previousClosingBalanceError,
    paymentMethodsSummary,
    categoryExpenses,
    categoryColors,
    upcomingPayments,
    installmentPaymentStatus,
  };
}
