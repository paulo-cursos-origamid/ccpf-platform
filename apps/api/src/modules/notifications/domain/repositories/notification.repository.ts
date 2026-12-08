import { NotificationEntity } from '../entities/notification.entity';
import { NotificationType } from '../enums/notification-type.enum';

/** Estrutura tipada usada pela aplicação para list Notifications Options. */
export interface ListNotificationsOptions {
  page: number;
  limit: number;
  unreadOnly?: boolean;
  type?: NotificationType;
}

/** Estrutura tipada usada pela aplicação para list Notifications Result. */
export interface ListNotificationsResult {
  notifications: NotificationEntity[];
  total: number;
}

/**
 * Contrato de persistência das notificações.
 */
export abstract class NotificationRepository {
  /** Cria a ocorrência a partir dos dados fornecidos. */
  abstract create(
    notification: NotificationEntity,
  ): Promise<NotificationEntity>;

  /** Lista as ocorrências associadas ao usuário informado. */
  abstract findManyByUserId(
    userId: string,
    options: ListNotificationsOptions,
  ): Promise<ListNotificationsResult>;

  /** Executa a operação count Unread By User Id sobre o contexto informado. */
  abstract countUnreadByUserId(userId: string): Promise<number>;

  /** Executa a operação find By Id And User Id sobre o contexto informado. */
  abstract findByIdAndUserId(
    id: string,
    userId: string,
  ): Promise<NotificationEntity | null>;

  /** Executa a operação save sobre o contexto informado. */
  abstract save(notification: NotificationEntity, userId: string): Promise<NotificationEntity>;

  /** Executa a operação mark All As Read sobre o contexto informado. */
  abstract markAllAsRead(userId: string, readAt: Date): Promise<number>;

  /** Remove many By Ids And User Id conforme as regras de autorização e estado. */
  abstract deleteManyByIdsAndUserId(
    ids: string[],
    userId: string,
  ): Promise<number>;
}
