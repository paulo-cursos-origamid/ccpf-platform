import { Injectable } from '@nestjs/common';

import { NotificationRepository } from '../../domain/repositories/notification.repository';

/**
 * Marca todas as notificações pendentes do usuário como lidas.
 */
@Injectable()
export class MarkAllNotificationsAsReadUseCase {
  constructor(
    private readonly notificationRepository: NotificationRepository,
  ) {}

  /** Executa o caso de uso com os dados informados e aplica as regras da operação. */
  async execute(userId: string): Promise<{ updated: number }> {
    const updated = await this.notificationRepository.markAllAsRead(
      userId,
      new Date(),
    );

    return { updated };
  }
}
