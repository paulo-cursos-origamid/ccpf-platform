/**
 * Níveis de severidade disponíveis para uma notificação.
 */
export type NotificationSeverity = "INFO" | "SUCCESS" | "WARNING" | "ERROR";

/** Dados de uma notificação recebida pelo usuário autenticado. */
export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  severity: NotificationSeverity;
  resourceType: string | null;
  resourceId: string | null;
  deduplicationKey: string | null;
  readAt: string | null;
  createdAt: string;
}

/** Contagem de notificações ainda não lidas retornada pela API. */
export interface NotificationUnreadCountResponse {
  count: number;
}

/** Metadados de paginação da listagem de notificações. */
export interface NotificationPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** Define o contrato de dados usado por `NotificationListResponse`. */
export interface NotificationListResponse {
  items: Notification[];
  meta: NotificationPagination;
}
