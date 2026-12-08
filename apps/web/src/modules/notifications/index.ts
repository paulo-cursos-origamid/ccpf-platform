/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
export {
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
  useNotifications,
  useUnreadNotificationCount,
} from "./hooks";

export {
  NotificationAccessGuard,
  NotificationBell,
  NotificationCenter,
  NotificationDropdown,
  NotificationItem,
} from "./components";

export { notificationService } from "./services";

export type {
  Notification,
  NotificationSeverity,
  NotificationUnreadCountResponse,
} from "./types";
