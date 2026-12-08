import { Injectable, NotFoundException } from '@nestjs/common';

import { FinancialGoalContributionEntity } from '../../../domain/entities/financial-goal-contribution.entity';
import { FinancialGoalRepository } from '../../../domain/repositories/financial-goal.repository';

/** Dados recebidos pela operação List Financial Goal Contributions. */
export interface ListFinancialGoalContributionsInput {
  goalId: string;
  tenantId: string;
}

/** Implementa o caso de uso List Financial Goal Contributions, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class ListFinancialGoalContributionsUseCase {
  constructor(
    private readonly financialGoalRepository: FinancialGoalRepository,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(
    input: ListFinancialGoalContributionsInput,
  ): Promise<FinancialGoalContributionEntity[]> {
    const goal = await this.financialGoalRepository.findById(
      input.goalId,
      input.tenantId,
    );

    if (!goal) {
      throw new NotFoundException('Financial goal not found');
    }

    return this.financialGoalRepository.listContributions(
      input.goalId,
      input.tenantId,
    );
  }
}
