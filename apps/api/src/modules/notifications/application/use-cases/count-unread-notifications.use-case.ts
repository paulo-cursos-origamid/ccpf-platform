import { Injectable } from '@nestjs/common';

import { NotificationRepository } from '../../domain/repositories/notification.repository';

/**
 * Retorna a quantidade de notificações não lidas do usuário autenticado.
 */
@Injectable()
export class CountUnreadNotificationsUseCase {
  constructor(
    private readonly notificationRepository: NotificationRepository,
  ) {}

  /** Executa o caso de uso com os dados informados e aplica as regras da operação. */
  async execute(userId: string): Promise<{ count: number }> {
    const count = await this.notificationRepository.countUnreadByUserId(userId);

    return { count };
  }
}
