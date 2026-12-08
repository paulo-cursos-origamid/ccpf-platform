import { BadRequestException, Injectable } from '@nestjs/common';

import { NotificationRepository } from '../../domain/repositories/notification.repository';

/** Implementa o caso de uso Delete Notifications, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class DeleteNotificationsUseCase {
  constructor(
    private readonly notificationRepository: NotificationRepository,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(ids: string[], userId: string) {
    const uniqueIds = [...new Set(ids)];

    if (uniqueIds.length === 0 || uniqueIds.length > 50) {
      throw new BadRequestException(
        'Selecione entre 1 e 50 notificações para excluir.',
      );
    }

    const deleted = await this.notificationRepository.deleteManyByIdsAndUserId(
      uniqueIds,
      userId,
    );

    return { deleted };
  }
}
