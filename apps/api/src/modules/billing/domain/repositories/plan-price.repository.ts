import { PlanPriceEntity } from '../entities/plan-price.entity';
import { BillingInterval } from '../enums/billing-interval.enum';

/** Implementa o acesso persistente relacionado a Plan Price, encapsulando consultas e comandos. */
export abstract class PlanPriceRepository {
  /** Cria a ocorrência a partir dos dados fornecidos e devolve a entidade resultante. */
  abstract create(planPrice: PlanPriceEntity): Promise<PlanPriceEntity>;

  /** Executa a operação find By Id sobre o contexto informado. */
  abstract findById(id: string): Promise<PlanPriceEntity | null>;

  /** Executa a operação find By Plan And Interval sobre o contexto informado. */
  abstract findByPlanAndInterval(
    planId: string,
    interval: BillingInterval,
  ): Promise<PlanPriceEntity | null>;

  /** Executa a operação find Active By Plan sobre o contexto informado. */
  abstract findActiveByPlan(planId: string): Promise<PlanPriceEntity[]>;

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(planPrice: PlanPriceEntity): Promise<PlanPriceEntity>;
}
