/**
 * Responsabilidade deste módulo: encapsula a lógica reutilizável de estado e integração desta área.
 */
"use client";

import { useState } from "react";

import { notificationService } from "../../services";

/**
 * Hook responsável por marcar uma notificação individual como lida.
 */
export function useMarkNotificationAsRead() {
  const [loading, setLoading] = useState(false);

  /** Marca uma notificação como lida e reflete o resultado no hook. */
  async function markAsRead(notificationId: string) {
    setLoading(true);

    try {
      return await notificationService.markAsRead(notificationId);
    } finally {
      setLoading(false);
    }
  }

  return {
    markAsRead,
    loading,
  };
}
