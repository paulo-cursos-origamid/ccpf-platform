import { CategoryDomain } from '@prisma/client';
import { FinancialObligationEntity } from '../entities/financial-obligation.entity';
import { FinancialObligationSettlementEntity } from '../entities/financial-obligation-settlement.entity';
import { FinancialObligationStatus } from '../enums/financial-obligation-status.enum';
import { FinancialObligationType } from '../enums/financial-obligation-type.enum';
import { FinancialObligationSourceType } from '../enums/financial-obligation-source-type.enum';

/** Estrutura tipada usada pela aplicação para financial Obligation Filters. */
export interface FinancialObligationFilters {
  type?: FinancialObligationType;
  status?: FinancialObligationStatus;
  sourceType?: FinancialObligationSourceType;
  accountId?: string;
  domain?: CategoryDomain;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}

/** Estrutura tipada usada pela aplicação para financial Obligation Installment Payment Status. */
export interface FinancialObligationInstallmentPaymentStatus {
  earlyCount: number;
  earlyAmount: string;
  onTimeCount: number;
  onTimeAmount: string;
  overdueCount: number;
  overdueAmount: string;
  currentCount: number;
  currentAmount: string;
}

/** Estrutura tipada usada pela aplicação para financial Obligation Summary. */
export interface FinancialObligationSummary {
  totalCount: number;
  pendingCount: number;
  partiallySettledCount: number;
  settledCount: number;
  canceledCount: number;
  totalRemainingAmount: string;
  overdueCount: number;
  overdueRemainingAmount: string;
  installmentPaymentStatus?: FinancialObligationInstallmentPaymentStatus;
}

/** Estrutura tipada usada pela aplicação para paginated Financial Obligations. */
export interface PaginatedFinancialObligations {
  data: FinancialObligationEntity[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
  summary: FinancialObligationSummary;
}

/** Estrutura tipada usada pela aplicação para settle Financial Obligation Options. */
export interface SettleFinancialObligationOptions {
  settlement: FinancialObligationSettlementEntity;
  description?: string;
}

/** Implementa o acesso persistente relacionado a Financial Obligation, encapsulando consultas e comandos. */
export abstract class FinancialObligationRepository {
  /** Cria a ocorrência a partir dos dados fornecidos e devolve a entidade resultante. */
  abstract create(
    obligation: FinancialObligationEntity,
  ): Promise<FinancialObligationEntity>;
  /** Cria or Find By Source após validar os dados recebidos. */
  abstract createOrFindBySource(
    obligation: FinancialObligationEntity,
  ): Promise<FinancialObligationEntity>;
  /** Executa a operação find By Id sobre o contexto informado. */
  abstract findById(
    id: string,
    tenantId: string,
    userId: string,
  ): Promise<FinancialObligationEntity | null>;
  /** Executa a operação find By Source sobre o contexto informado. */
  abstract findBySource(
    tenantId: string,
    userId: string,
    sourceType: FinancialObligationSourceType,
    sourceId: string,
  ): Promise<FinancialObligationEntity | null>;
  /** Lista as ocorrências que satisfaçam os filtros informados. */
  abstract findMany(
    tenantId: string,
    userId: string,
    filters: FinancialObligationFilters,
  ): Promise<FinancialObligationEntity[]>;
  /** Executa a operação find Many Paginated sobre o contexto informado. */
  abstract findManyPaginated(
    tenantId: string,
    userId: string,
    filters: FinancialObligationFilters,
  ): Promise<PaginatedFinancialObligations>;
  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(
    obligation: FinancialObligationEntity,
  ): Promise<FinancialObligationEntity>;
  /** Cancela a ocorrência, respeitando as regras de estado vigentes. */
  abstract cancel(obligation: FinancialObligationEntity): Promise<void>;
  /** Registra a liquidação da obrigação e atualiza seu estado. */
  abstract settle(
    obligation: FinancialObligationEntity,
    options: SettleFinancialObligationOptions,
  ): Promise<FinancialObligationEntity>;
}
