import { Injectable } from '@nestjs/common';
import { FinancialObligationEntity } from '../../../domain/entities/financial-obligation.entity';
import { FinancialObligationRepository } from '../../../domain/repositories/financial-obligation.repository';
import {
  FinancialObligationReferenceInput,
  FinancialObligationsApplicationService,
} from '../../financial-obligations-application.service';

/** Dados recebidos pela operação Create Financial Obligation. */
export interface CreateFinancialObligationInput extends FinancialObligationReferenceInput {
  title: string;
  amount: string;
  dueDate: Date;
  counterparty?: string | null;
  description?: string | null;
}

/** Implementa o caso de uso Create Financial Obligation, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class CreateFinancialObligationUseCase {
  constructor(
    private readonly obligations: FinancialObligationsApplicationService,
    private readonly repository: FinancialObligationRepository,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: CreateFinancialObligationInput) {
    await this.obligations.validateReferences(input);
    const obligation = this.obligations.fromDomain(
      () =>
        new FinancialObligationEntity({
          ...input,
          type: input.type,
          dueDate: this.obligations.parseDate(
            input.dueDate,
            'Data de vencimento inválida.',
          ),
        }),
    );
    return this.repository.create(obligation);
  }
}
