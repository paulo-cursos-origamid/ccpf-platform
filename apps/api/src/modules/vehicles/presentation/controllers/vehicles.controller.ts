import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  CurrentTenant,
  TenantContextGuard,
} from '../../../tenant/presentation';
import type { TenantContext } from '../../../tenant/presentation';
import { JwtAuthGuard } from '../../../identity/infrastructure/auth';
import { SubscriptionAccessGuard } from '../../../billing/presentation/guards/subscription-access.guard';
import { PlanFeatureGuard } from '../../../billing/presentation/guards/plan-feature.guard';
import { RequireFeature } from '../../../billing/presentation/decorators/require-feature.decorator';
import { PlanFeatureCode } from '../../../billing/domain/enums/plan-feature-code.enum';

import { ManageVehiclesUseCase } from '../../application/use-cases/manage-vehicles.use-case';
import { CreateVehicleDto } from '../dto/create-vehicle.dto';
import { UpdateVehicleDto } from '../dto/update-vehicle.dto';
import { CreateVehicleOperationDto } from '../dto/create-vehicle-operation.dto';
import { CreateVehicleOperationUseCase } from '../../application/use-cases/create-vehicle-operation.use-case';
import { ListVehicleOperationsUseCase } from '../../application/use-cases/list-vehicle-operations.use-case';
import { GetVehiclesDashboardUseCase } from '../../application/use-cases/get-vehicles-dashboard.use-case';

/** Expõe o gerenciamento de veículos respeitando autenticação, plano e Espaço ativo. */
@ApiTags('Vehicles')
@ApiBearerAuth('access-token')
@ApiHeader({
  name: 'X-Tenant-Id',
  description: 'Identificador do Espaço ativo.',
  required: true,
})
@Controller('vehicles')
@UseGuards(
  JwtAuthGuard,
  TenantContextGuard,
  SubscriptionAccessGuard,
  PlanFeatureGuard,
)
@RequireFeature(PlanFeatureCode.VEHICLES)
export class VehiclesController {
  constructor(
    private readonly manageVehicles: ManageVehiclesUseCase,
    private readonly createOperation: CreateVehicleOperationUseCase,
    private readonly listOperations: ListVehicleOperationsUseCase,
    private readonly getDashboard: GetVehiclesDashboardUseCase,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Cadastrar veículo' })
  create(
    @CurrentTenant() tenant: TenantContext,
    @Body() dto: CreateVehicleDto,
  ) {
    return this.manageVehicles.create(tenant.tenantId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar veículos do Espaço' })
  list(@CurrentTenant() tenant: TenantContext) {
    return this.manageVehicles.list(tenant.tenantId);
  }

  /**
   * Retorna indicadores operacionais e financeiros do Espaço ativo.
   * A rota está antes de :id para que "dashboard" não seja interpretado como identificador.
   */
  @Get('dashboard')
  @ApiOperation({ summary: 'Consultar dashboard de veículos' })
  getDashboardData(@CurrentTenant() tenant: TenantContext) {
    return this.getDashboard.execute({
      tenantId: tenant.tenantId,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar veículo e operações recentes' })
  get(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
  ) {
    return this.manageVehicles.get(tenant.tenantId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar veículo' })
  update(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() dto: UpdateVehicleDto,
  ) {
    return this.manageVehicles.update(tenant.tenantId, id, dto);
  }

  @Post('operations')
  @ApiOperation({ summary: 'Registrar abastecimento, manutenção ou despesa do veículo' })
  createOperationRecord(
    @CurrentTenant() tenant: TenantContext,
    @Body() dto: CreateVehicleOperationDto,
  ) {
    return this.createOperation.execute(
      tenant.tenantId,
      tenant.userId,
      dto,
    );
  }

  @Get(':id/operations')
  @ApiOperation({ summary: 'Consultar histórico de operações do veículo' })
  listOperationsForVehicle(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
  ) {
    return this.listOperations.execute(tenant.tenantId, id);
  }

  /** Desativa o veículo sem apagar seu histórico operacional ou financeiro. */
  @Post(':id/archive')
  @ApiOperation({ summary: 'Arquivar veículo preservando o histórico' })
  archive(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
  ) {
    return this.manageVehicles.archive(tenant.tenantId, id);
  }
}
