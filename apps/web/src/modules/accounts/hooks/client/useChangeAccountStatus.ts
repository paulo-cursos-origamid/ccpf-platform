/**
 * Responsabilidade: executar a transição de status de uma conta
 * e informar à interface qual conta está sendo processada.
 */
"use client";

import { useState } from "react";

import { accountsService } from "../../services/accounts.service";

export function useChangeAccountStatus() {
  const [loadingAccountId, setLoadingAccountId] = useState<string | null>(null);
  const [error, setError] = useState(false);

  async function changeStatus(accountId: string, activate: boolean) {
    setLoadingAccountId(accountId);
    setError(false);

    try {
      return activate
        ? await accountsService.activate(accountId)
        : await accountsService.deactivate(accountId);
    } catch {
      setError(true);
      return null;
    } finally {
      setLoadingAccountId(null);
    }
  }

  return { changeStatus, loadingAccountId, error };
}
