import { Injectable, NotFoundException } from '@nestjs/common';

import { FinancialGoalStatus } from '../../../domain/enums/financial-goal-status.enum';
import { FinancialGoalRepository } from '../../../domain/repositories/financial-goal.repository';
import { FinancialGoalOutput } from '../list-financial-goals/list-financial-goals.use-case';

/** Dados recebidos pela operação Get Financial Goal. */
export interface GetFinancialGoalInput {
  id: string;
  tenantId: string;
}

/** Implementa o caso de uso Get Financial Goal, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class GetFinancialGoalUseCase {
  constructor(
    private readonly financialGoalRepository: FinancialGoalRepository,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: GetFinancialGoalInput): Promise<FinancialGoalOutput> {
    const goal = await this.financialGoalRepository.findById(
      input.id,
      input.tenantId,
    );

    if (!goal) {
      throw new NotFoundException('Financial goal not found');
    }

    const progress = await this.financialGoalRepository.getProgress(
      goal.id,
      input.tenantId,
      goal.targetAmount,
    );

    const effectiveStatus =
      goal.status === FinancialGoalStatus.ARCHIVED
        ? FinancialGoalStatus.ARCHIVED
        : progress.totalAmount >= goal.targetAmount
          ? FinancialGoalStatus.COMPLETED
          : FinancialGoalStatus.ACTIVE;

    return { goal, progress, effectiveStatus };
  }
}
