import { Module } from '@nestjs/common';
import { PayRecurringBillUseCase } from './application/pay-recurring-bill.use-case';
import { UpdateRecurringBillUseCase } from './application/update-recurring-bill.use-case';

import { PrismaModule } from '../../infrastructure/database/prisma.module';
import { IdentityModule } from '../identity/identity.module';
import { TenantModule } from '../tenant/tenant.module';
import { BillingModule } from '../billing/billing.module';
import { AccountsPayableReceivableModule } from '../accounts-payable-receivable/accounts-payable-receivable.module';
import { CreditCardsModule } from '../credit-cards/credit-cards.module';

import { CreateRecurringBillUseCase } from './application/create-recurring-bill.use-case';
import { ListRecurringBillsUseCase } from './application/list-recurring-bills.use-case';
import { GenerateRecurringBillOccurrencesUseCase } from './application/generate-recurring-bill-occurrences.use-case';
import { RecurringBillsController } from './presentation/recurring-bills.controller';

/** Registra e conecta os componentes Nest associados ao módulo Recurring Bills. */
@Module({
  imports: [
    PrismaModule,
    IdentityModule,
    TenantModule,
    BillingModule,
    AccountsPayableReceivableModule,
    CreditCardsModule,
  ],
  controllers: [RecurringBillsController],
  providers: [
    CreateRecurringBillUseCase,
    ListRecurringBillsUseCase,
    GenerateRecurringBillOccurrencesUseCase,
    PayRecurringBillUseCase,
    UpdateRecurringBillUseCase,
  ],
})
export class RecurringBillsModule {}
