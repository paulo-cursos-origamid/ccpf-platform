import { CategoryDomain } from '@prisma/client';
import {
  Body,
  ParseEnumPipe,
  Controller,
  Get,
  Param,
  Post,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../../identity/infrastructure/auth';
import { CurrentTenant, TenantContextGuard } from '../../tenant/presentation';
import type { TenantContext } from '../../tenant/presentation';
import { SubscriptionAccessGuard } from '../../billing/presentation/guards/subscription-access.guard';

import { CreateRecurringBillUseCase } from '../application/create-recurring-bill.use-case';
import { ListRecurringBillsUseCase } from '../application/list-recurring-bills.use-case';
import { GenerateRecurringBillOccurrencesUseCase } from '../application/generate-recurring-bill-occurrences.use-case';
import { CreateRecurringBillDto } from './create-recurring-bill.dto';
import { PayRecurringBillDto } from './pay-recurring-bill.dto';
import { PayRecurringBillUseCase } from '../application/pay-recurring-bill.use-case';
import { UpdateRecurringBillUseCase } from '../application/update-recurring-bill.use-case';
import { UpdateRecurringBillDto } from './update-recurring-bill.dto';

/** Expõe os endpoints HTTP relacionados a Recurring Bills e adapta requisições para os casos de uso. */
@ApiTags('Recurring Bills')
@ApiBearerAuth('access-token')
@ApiHeader({
  name: 'X-Tenant-Id',
  description: 'Identificador do Espaço ativo.',
  required: true,
})
@Controller('recurring-bills')
@UseGuards(JwtAuthGuard, TenantContextGuard, SubscriptionAccessGuard)
export class RecurringBillsController {
  constructor(
    private readonly createBill: CreateRecurringBillUseCase,
    private readonly listBills: ListRecurringBillsUseCase,
    private readonly generateOccurrences: GenerateRecurringBillOccurrencesUseCase,
    private readonly payBill: PayRecurringBillUseCase,
    private readonly updateBill: UpdateRecurringBillUseCase,
  ) {}

  /** Cria a ocorrência a partir dos dados fornecidos e devolve a entidade resultante. */
  @Post()
  @ApiOperation({
    summary: 'Cadastrar conta recorrente',
    description:
      'Cadastra uma despesa recorrente sem movimentar saldo ou Ledger.',
  })
  create(
    @CurrentTenant() tenant: TenantContext,
    @Body() dto: CreateRecurringBillDto,
  ) {
    return this.createBill.execute({
      ...dto,
      tenantId: tenant.tenantId,
      userId: tenant.userId,
    });
  }

  /** Executa a operação list sobre o contexto informado. */
  @Get()
  @ApiOperation({
    summary: 'Listar contas recorrentes do Espaço ativo',
  })
  @ApiQuery({
    name: 'domain',
    required: false,
    enum: CategoryDomain,
    description: 'Filtra contas recorrentes pelas categorias do domínio.',
  })
  list(
    @CurrentTenant() tenant: TenantContext,
    @Query('domain', new ParseEnumPipe(CategoryDomain, { optional: true }))
    domain?: CategoryDomain,
  ) {
    return this.listBills.execute(tenant.tenantId, tenant.userId, domain);
  }

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  @Patch(':id')
  @ApiOperation({
    summary: 'Editar conta recorrente',
    description:
      'Somente quem cadastrou pode alterar o dia ou valor previsto. Vencimentos pendentes futuros são sincronizados; contas com vencimento pendente atrasado não podem ser editadas.',
  })
  update(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() dto: UpdateRecurringBillDto,
  ) {
    return this.updateBill.execute({
      tenantId: tenant.tenantId,
      userId: tenant.userId,
      recurringBillId: id,
      dueDay: dto.dueDay,
      expectedAmount: dto.expectedAmount,
    });
  }

  /** Executa a operação generate sobre o contexto informado. */
  @Post(':id/generate')
  @ApiOperation({
    summary: 'Gerar vencimentos da conta recorrente',
    description:
      'Gera vencimentos sem duplicar cobranças e sem movimentar saldo.',
  })
  generate(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    return this.generateOccurrences.execute(tenant.tenantId, tenant.userId, id);
  }

  /** Executa o pagamento e propaga os efeitos financeiros da operação. */
  @Post(':id/occurrences/:occurrenceId/pay')
  @ApiOperation({
    summary: 'Registrar pagamento de vencimento recorrente',
    description:
      'Registra despesa, Ledger, saldo e vencimento na mesma transação.',
  })
  pay(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Param('occurrenceId') occurrenceId: string,
    @Body() dto: PayRecurringBillDto,
  ) {
    return this.payBill.execute({
      ...dto,
      tenantId: tenant.tenantId,
      userId: tenant.userId,
      recurringBillId: id,
      occurrenceId,
    });
  }
}
