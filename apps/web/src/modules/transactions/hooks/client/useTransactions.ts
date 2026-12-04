"use client";

import { useCallback, useEffect, useState } from "react";
import { useTenantStore } from "@/modules/tenant/stores";
import { transactionsService } from "../../services/transactions.service";
import type { Transaction, TransactionType } from "../../types/transaction";

export function useTransactions(type?: TransactionType, month?: string) {
  const activeTenantId = useTenantStore((state) => state.activeTenantId);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadTransactions = useCallback(async () => {
    if (!activeTenantId) {
      setTransactions([]);
      setLoading(false);
      setError(null);
      return [];
    }

    setLoading(true);
    setError(null);

    try {
      const result = await transactionsService.list(type, month);
      setTransactions(result);
      return result;
    } catch (err) {
      setTransactions([]);
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [activeTenantId, type, month]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!activeTenantId) {
        setTransactions([]);
        setLoading(false);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const result = await transactionsService.list(type, month);
        if (!cancelled) setTransactions(result);
      } catch (err) {
        if (!cancelled) {
          setTransactions([]);
          setError(err);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [activeTenantId, type, month]);

  return { transactions, loading, error, loadTransactions };
}
