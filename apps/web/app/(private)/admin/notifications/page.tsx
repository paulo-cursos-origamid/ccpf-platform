/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
"use client";

import {
  NotificationAccessGuard,
  NotificationCenter,
} from "@/modules/notifications";

/** Componente React `NotificationsPage` que renderiza a interface responsável por esta parte da tela. */
export default function NotificationsPage() {
  return (
    <NotificationAccessGuard>
      <NotificationCenter />
    </NotificationAccessGuard>
  );
}
