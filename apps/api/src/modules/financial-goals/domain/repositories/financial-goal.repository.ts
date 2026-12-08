import { FinancialGoalEntity } from '../entities/financial-goal.entity';
import { FinancialGoalContributionEntity } from '../entities/financial-goal-contribution.entity';

/** Estrutura tipada usada pela aplicação para financial Goal Progress. */
export interface FinancialGoalProgress {
  contributionsAmount: number;
  transfersAmount: number;
  totalAmount: number;
  remainingAmount: number;
  percentage: number;
}

/** Implementa o acesso persistente relacionado a Financial Goal, encapsulando consultas e comandos. */
export abstract class FinancialGoalRepository {
  /** Cria a ocorrência a partir dos dados fornecidos e devolve a entidade resultante. */
  abstract create(goal: FinancialGoalEntity): Promise<FinancialGoalEntity>;

  /** Executa a operação find By Id sobre o contexto informado. */
  abstract findById(
    id: string,
    tenantId: string,
  ): Promise<FinancialGoalEntity | null>;

  /** Lista as ocorrências que satisfaçam os filtros informados. */
  abstract findMany(tenantId: string): Promise<FinancialGoalEntity[]>;

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(
    goal: FinancialGoalEntity,
    tenantId: string,
  ): Promise<FinancialGoalEntity>;

  /** Cria contribution após validar os dados recebidos. */
  abstract createContribution(
    contribution: FinancialGoalContributionEntity,
  ): Promise<FinancialGoalContributionEntity>;

  /** Lista contributions aplicando os filtros e critérios definidos. */
  abstract listContributions(
    goalId: string,
    tenantId: string,
  ): Promise<FinancialGoalContributionEntity[]>;

  /** Executa a operação soft Delete Contribution sobre o contexto informado. */
  abstract softDeleteContribution(
    contributionId: string,
    goalId: string,
    tenantId: string,
  ): Promise<boolean>;

  /** Obtém progress conforme o contexto informado. */
  abstract getProgress(
    goalId: string,
    tenantId: string,
    targetAmount: number,
  ): Promise<FinancialGoalProgress>;
}
