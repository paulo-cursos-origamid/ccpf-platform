import { Module } from '@nestjs/common';

import { PrismaModule } from '../../infrastructure/database/prisma.module';
import { TenantModule } from '../tenant/tenant.module';
import { BillingModule } from '../billing/billing.module';
import { TransactionsModule } from '../transactions/transactions.module';
import { CreditCardsModule } from '../credit-cards/credit-cards.module';

import { ManageVehiclesUseCase } from './application/use-cases/manage-vehicles.use-case';
import { CreateVehicleOperationUseCase } from './application/use-cases/create-vehicle-operation.use-case';
import { ListVehicleOperationsUseCase } from './application/use-cases/list-vehicle-operations.use-case';
import { UpdateVehicleFuelingUseCase } from './application/use-cases/update-vehicle-fueling.use-case';
import { GetVehiclesDashboardUseCase } from './application/use-cases/get-vehicles-dashboard.use-case';
import { ManageVehicleMaintenancePlansUseCase } from './application/use-cases/manage-vehicle-maintenance-plans.use-case';
import { VehiclesController } from './presentation/controllers/vehicles.controller';

/**
 * Registra os componentes do domínio Veículos.
 *
 * PrismaModule fornece persistência; TenantModule disponibiliza o contexto
 * do Espaço ativo; BillingModule protege o acesso conforme o plano contratado.
 * Os casos de uso concentram as regras de cadastro, operações e indicadores.
 */
@Module({
  imports: [
    PrismaModule,
    TenantModule,
    BillingModule,
    CreditCardsModule,
    TransactionsModule,
  ],
  controllers: [VehiclesController],
  providers: [
    ManageVehiclesUseCase,
    CreateVehicleOperationUseCase,
    ListVehicleOperationsUseCase,
    UpdateVehicleFuelingUseCase,
    GetVehiclesDashboardUseCase,
    ManageVehicleMaintenancePlansUseCase,
  ],
})
export class VehiclesModule {}
