import { Injectable, NotFoundException } from '@nestjs/common';

import { FinancialGoalEntity } from '../../../domain/entities/financial-goal.entity';
import { FinancialGoalRepository } from '../../../domain/repositories/financial-goal.repository';

/** Dados recebidos pela operação Restore Financial Goal. */
export interface RestoreFinancialGoalInput {
  id: string;
  tenantId: string;
}

/** Implementa o caso de uso Restore Financial Goal, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class RestoreFinancialGoalUseCase {
  constructor(
    private readonly financialGoalRepository: FinancialGoalRepository,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(
    input: RestoreFinancialGoalInput,
  ): Promise<FinancialGoalEntity> {
    const goal = await this.financialGoalRepository.findById(
      input.id,
      input.tenantId,
    );

    if (!goal) {
      throw new NotFoundException('Financial goal not found');
    }

    goal.restore();

    return this.financialGoalRepository.update(goal, input.tenantId);
  }
}
