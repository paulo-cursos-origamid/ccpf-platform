import { Injectable, NotFoundException } from '@nestjs/common';

import { FinancialGoalRepository } from '../../../domain/repositories/financial-goal.repository';

/** Dados recebidos pela operação Remove Financial Goal Contribution. */
export interface RemoveFinancialGoalContributionInput {
  contributionId: string;
  goalId: string;
  tenantId: string;
}

/** Implementa o caso de uso Remove Financial Goal Contribution, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class RemoveFinancialGoalContributionUseCase {
  constructor(
    private readonly financialGoalRepository: FinancialGoalRepository,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: RemoveFinancialGoalContributionInput): Promise<void> {
    const goal = await this.financialGoalRepository.findById(
      input.goalId,
      input.tenantId,
    );

    if (!goal) {
      throw new NotFoundException('Financial goal not found');
    }

    const removed = await this.financialGoalRepository.softDeleteContribution(
      input.contributionId,
      input.goalId,
      input.tenantId,
    );

    if (!removed) {
      throw new NotFoundException('Financial goal contribution not found');
    }
  }
}
