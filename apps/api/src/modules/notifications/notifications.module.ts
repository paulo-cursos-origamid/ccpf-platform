import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';

import { PrismaModule } from '../../infrastructure/database/prisma.module';

import { ProcessDueDateNotificationsUseCase } from './application/use-cases/process-due-date-notifications.use-case';
import { DueDateNotificationScheduler } from './application/use-cases/due-date-notification.scheduler';
import { CountUnreadNotificationsUseCase } from './application/use-cases/count-unread-notifications.use-case';
import { DeleteNotificationsUseCase } from './application/use-cases/delete-notifications.use-case';
import { CreateNotificationUseCase } from './application/use-cases/create-notification.use-case';
import { CreateNotificationsForPermissionUseCase } from './application/use-cases/create-notifications-for-permission.use-case';
import { ListNotificationsUseCase } from './application/use-cases/list-notifications.use-case';
import { MarkAllNotificationsAsReadUseCase } from './application/use-cases/mark-all-notifications-as-read.use-case';
import { MarkNotificationAsReadUseCase } from './application/use-cases/mark-notification-as-read.use-case';

import { NotificationRepository } from './domain/repositories/notification.repository';
import { NotificationRecipientRepository } from './domain/repositories/notification-recipient.repository';

import {
  PrismaNotificationRecipientRepository,
  PrismaNotificationRepository,
} from './infrastructure/persistence/prisma-notification.repository';

import { NotificationsController } from './presentation/controllers/notifications.controller';

/** Registra e conecta os componentes Nest associados ao módulo Notifications. */
@Module({
  imports: [PrismaModule, PassportModule],
  controllers: [NotificationsController],
  providers: [
    CreateNotificationUseCase,
    ProcessDueDateNotificationsUseCase,
    DueDateNotificationScheduler,
    CreateNotificationsForPermissionUseCase,
    ListNotificationsUseCase,
    CountUnreadNotificationsUseCase,
    MarkNotificationAsReadUseCase,
    MarkAllNotificationsAsReadUseCase,
    DeleteNotificationsUseCase,
    {
      provide: NotificationRepository,
      useClass: PrismaNotificationRepository,
    },
    {
      provide: NotificationRecipientRepository,
      useClass: PrismaNotificationRecipientRepository,
    },
  ],
  exports: [CreateNotificationUseCase, CreateNotificationsForPermissionUseCase],
})
export class NotificationsModule {}
