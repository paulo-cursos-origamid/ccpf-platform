"use client";

import { useState } from "react";

import { creditCardsService } from "../../services/credit-cards.service";

/** Executa a transição de estado e expõe o cartão em processamento para a interface. */
export function useChangeCreditCardStatus() {
  const [loadingCardId, setLoadingCardId] = useState<string | null>(null);
  const [error, setError] = useState(false);

  async function changeStatus(cardId: string, activate: boolean) {
    setLoadingCardId(cardId);
    setError(false);

    try {
      return activate
        ? await creditCardsService.activate(cardId)
        : await creditCardsService.deactivate(cardId);
    } catch {
      setError(true);
      return null;
    } finally {
      setLoadingCardId(null);
    }
  }

  return { changeStatus, loadingCardId, error };
}
