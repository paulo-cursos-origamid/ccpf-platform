import { PlanEntity } from '../entities/plan.entity';

/** Implementa o acesso persistente relacionado a Plan, encapsulando consultas e comandos. */
export abstract class PlanRepository {
  /** Cria a ocorrência a partir dos dados fornecidos e devolve a entidade resultante. */
  abstract create(plan: PlanEntity): Promise<PlanEntity>;

  /** Executa a operação find By Id sobre o contexto informado. */
  abstract findById(id: string): Promise<PlanEntity | null>;

  /** Executa a operação find By Code sobre o contexto informado. */
  abstract findByCode(code: string): Promise<PlanEntity | null>;

  /** Executa a operação find Public Plans sobre o contexto informado. */
  abstract findPublicPlans(): Promise<PlanEntity[]>;

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(plan: PlanEntity): Promise<PlanEntity>;
}
