import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { CurrentTenant, TenantContextGuard } from '../../tenant/presentation';
import type { TenantContext } from '../../tenant/presentation';
import { JwtAuthGuard } from '../../identity/infrastructure/auth';
import { SubscriptionAccessGuard } from '../../billing/presentation/guards/subscription-access.guard';
import { CreateCreditCardUseCase } from '../application/use-cases/create-credit-card/create-credit-card.use-case';
import { ListCreditCardsUseCase } from '../application/use-cases/list-credit-cards/list-credit-cards.use-case';
import { GetCreditCardUseCase } from '../application/use-cases/get-credit-card/get-credit-card.use-case';
import { UpdateCreditCardUseCase } from '../application/use-cases/update-credit-card/update-credit-card.use-case';
import { ArchiveCreditCardUseCase } from '../application/use-cases/archive-credit-card/archive-credit-card.use-case';
import { ActivateCreditCardUseCase } from '../application/use-cases/activate-credit-card/activate-credit-card.use-case';
import { DeactivateCreditCardUseCase } from '../application/use-cases/deactivate-credit-card/deactivate-credit-card.use-case';
import { UpdateCreditCardPurchaseUseCase } from '../application/use-cases/update-credit-card-purchase/update-credit-card-purchase.use-case';
import { CreateCreditCardPurchaseUseCase } from '../application/use-cases/create-credit-card-purchase/create-credit-card-purchase.use-case';
import { UpdateCreditCardPurchaseDto } from './dto/update-credit-card-purchase.dto';
import { CreateCreditCardPurchaseDto } from './dto/create-credit-card-purchase.dto';
import { CreateCreditCardDto } from './dto/create-credit-card.dto';
import { UpdateCreditCardDto } from './dto/update-credit-card.dto';
import { PayCreditCardInvoiceUseCase } from '../application/use-cases/pay-credit-card-invoice/pay-credit-card-invoice.use-case';
import { PayCreditCardInvoiceDto } from './dto/pay-credit-card-invoice.dto';
import { ListCreditCardInvoicesUseCase } from '../application/use-cases/list-credit-card-invoices/list-credit-card-invoices.use-case';
import { GetCreditCardDashboardUseCase } from '../application/use-cases/get-credit-card-dashboard/get-credit-card-dashboard.use-case';
import { GetCreditCardInvoiceUseCase } from '../application/use-cases/get-credit-card-invoice/get-credit-card-invoice.use-case';
import { ListCreditCardInvoicesQueryDto } from './dto/list-credit-card-invoices-query.dto';

/** Expõe os endpoints HTTP relacionados a Credit Cards e adapta requisições para os casos de uso. */
@ApiTags('Credit Cards')
@ApiBearerAuth('access-token')
@ApiHeader({
  name: 'X-Tenant-Id',
  description: 'Identificador do Espaço ativo.',
  required: true,
})
@Controller('credit-cards')
@UseGuards(JwtAuthGuard, TenantContextGuard, SubscriptionAccessGuard)
export class CreditCardsController {
  constructor(
    private readonly createCard: CreateCreditCardUseCase,
    private readonly listCards: ListCreditCardsUseCase,
    private readonly getCard: GetCreditCardUseCase,
    private readonly updateCard: UpdateCreditCardUseCase,
    private readonly archiveCard: ArchiveCreditCardUseCase,
    private readonly activateCard: ActivateCreditCardUseCase,
    private readonly deactivateCard: DeactivateCreditCardUseCase,
    private readonly createPurchase: CreateCreditCardPurchaseUseCase,
    private readonly updatePurchase: UpdateCreditCardPurchaseUseCase,
    private readonly payInvoice: PayCreditCardInvoiceUseCase,
    private readonly listInvoicesUseCase: ListCreditCardInvoicesUseCase,
    private readonly getInvoiceUseCase: GetCreditCardInvoiceUseCase,
    private readonly getDashboard: GetCreditCardDashboardUseCase,
  ) {}

  /** Cria a ocorrência a partir dos dados fornecidos e devolve a entidade resultante. */
  @Post()
  @ApiOperation({ summary: 'Cadastrar cartão de crédito' })
  create(
    @CurrentTenant() tenant: TenantContext,
    @Body() dto: CreateCreditCardDto,
  ) {
    return this.createCard.execute({
      ...dto,
      tenantId: tenant.tenantId,
      userId: tenant.userId,
    });
  }

  /** Executa a operação list sobre o contexto informado. */
  @Get()
  @ApiOperation({ summary: 'Listar cartões de crédito do Espaço' })
  list(@CurrentTenant() tenant: TenantContext) {
    return this.listCards.execute({
      tenantId: tenant.tenantId,
      userId: tenant.userId,
    });
  }

  /** Obtém dashboard Data conforme o contexto informado. */
  @Get('dashboard')
  @ApiOperation({ summary: 'Consultar dashboard dos cartões de crédito' })
  getDashboardData(@CurrentTenant() tenant: TenantContext) {
    return this.getDashboard.execute({
      tenantId: tenant.tenantId,
    });
  }

  /** Lista invoices aplicando os filtros e critérios definidos. */
  @Get('invoices')
  @ApiOperation({ summary: 'Listar faturas e indicadores dos cartões' })
  listInvoices(
    @CurrentTenant() tenant: TenantContext,
    @Query() query: ListCreditCardInvoicesQueryDto,
  ) {
    return this.listInvoicesUseCase.execute({
      tenantId: tenant.tenantId,
      ...query,
    });
  }

  /** Obtém invoice conforme o contexto informado. */
  @Get('invoices/:invoiceId')
  @ApiOperation({ summary: 'Consultar fatura, compras e parcelas' })
  getInvoice(
    @CurrentTenant() tenant: TenantContext,
    @Param('invoiceId') invoiceId: string,
  ) {
    return this.getInvoiceUseCase.execute({
      invoiceId,
      tenantId: tenant.tenantId,
      userId: tenant.userId,
    });
  }

  /** Executa a operação get sobre o contexto informado. */
  @Get(':id')
  @ApiOperation({ summary: 'Consultar cartão de crédito' })
  get(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    return this.getCard.execute({
      cardId: id,
      tenantId: tenant.tenantId,
      userId: tenant.userId,
    });
  }

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar cartão de crédito' })
  update(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() dto: UpdateCreditCardDto,
  ) {
    return this.updateCard.execute({
      ...dto,
      cardId: id,
      tenantId: tenant.tenantId,
      userId: tenant.userId,
    });
  }

  /** Arquiva a ocorrência sem excluir seu histórico. */
  @Post(':id/archive')
  @ApiOperation({ summary: 'Arquivar cartão de crédito' })
  archive(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    return this.archiveCard.execute({
      cardId: id,
      tenantId: tenant.tenantId,
      userId: tenant.userId,
    });
  }

  /** Reativa um cartão que foi temporariamente desativado. */
  @Post(':id/activate')
  @ApiOperation({ summary: 'Ativar cartão de crédito' })
  activate(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    return this.activateCard.execute({
      cardId: id,
      tenantId: tenant.tenantId,
      userId: tenant.userId,
    });
  }

  /** Desativa temporariamente o cartão sem apagar faturas ou compras anteriores. */
  @Post(':id/deactivate')
  @ApiOperation({ summary: 'Desativar cartão de crédito' })
  deactivate(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    return this.deactivateCard.execute({
      cardId: id,
      tenantId: tenant.tenantId,
      userId: tenant.userId,
    });
  }

  /** Atualiza purchase Entry preservando as regras da entidade. */
  @Patch(':id/purchases/:purchaseId')
  @ApiOperation({
    summary: 'Corrigir valor e quantidade de parcelas de uma compra',
  })
  updatePurchaseEntry(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') cardId: string,
    @Param('purchaseId') purchaseId: string,
    @Body() dto: UpdateCreditCardPurchaseDto,
  ) {
    return this.updatePurchase.execute({
      ...dto,
      creditCardId: cardId,
      purchaseId,
      tenantId: tenant.tenantId,
      userId: tenant.userId,
    });
  }

  /** Cria purchase Entry após validar os dados recebidos. */
  @Post(':id/purchases')
  @ApiOperation({ summary: 'Registrar compra no cartão de crédito' })
  createPurchaseEntry(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') cardId: string,
    @Body() dto: CreateCreditCardPurchaseDto,
  ) {
    return this.createPurchase.execute({
      ...dto,
      creditCardId: cardId,
      tenantId: tenant.tenantId,
      userId: tenant.userId,
    });
  }

  /** Executa o pagamento e propaga os efeitos financeiros da operação. */
  @Post('invoices/:invoiceId/pay')
  @ApiOperation({ summary: 'Pagar fatura do cartão de crédito' })
  pay(
    @CurrentTenant() tenant: TenantContext,
    @Param('invoiceId') invoiceId: string,
    @Body() dto: PayCreditCardInvoiceDto,
  ) {
    return this.payInvoice.execute({
      invoiceId,
      tenantId: tenant.tenantId,
      userId: tenant.userId,
      accountId: dto.accountId,
      settledAt: new Date(dto.settledAt),
      paymentMethod: dto.paymentMethod,
      principalAmount: dto.principalAmount,
      interestAmount: dto.interestAmount,
      feeAmount: dto.feeAmount,
      discountAmount: dto.discountAmount,
      description: dto.description,
    });
  }
}
