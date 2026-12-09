import { Injectable, NotFoundException } from '@nestjs/common';

import { FinancialGoalEntity } from '../../../domain/entities/financial-goal.entity';
import { FinancialGoalRepository } from '../../../domain/repositories/financial-goal.repository';

/** Dados recebidos pela operação Archive Financial Goal. */
export interface ArchiveFinancialGoalInput {
  id: string;
  tenantId: string;
}

/** Implementa o caso de uso Archive Financial Goal, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class ArchiveFinancialGoalUseCase {
  constructor(
    private readonly financialGoalRepository: FinancialGoalRepository,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(
    input: ArchiveFinancialGoalInput,
  ): Promise<FinancialGoalEntity> {
    const goal = await this.financialGoalRepository.findById(
      input.id,
      input.tenantId,
    );

    if (!goal) {
      throw new NotFoundException('Financial goal not found');
    }

    goal.archive();

    return this.financialGoalRepository.update(goal, input.tenantId);
  }
}
