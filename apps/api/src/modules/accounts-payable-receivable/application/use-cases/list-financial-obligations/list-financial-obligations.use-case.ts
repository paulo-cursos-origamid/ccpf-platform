import { Injectable } from '@nestjs/common';
import {
  FinancialObligationFilters,
  FinancialObligationRepository,
} from '../../../domain/repositories/financial-obligation.repository';

/** Implementa o caso de uso List Financial Obligations, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class ListFinancialObligationsUseCase {
  constructor(private readonly repository: FinancialObligationRepository) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  execute(
    tenantId: string,
    userId: string,
    filters: FinancialObligationFilters,
  ) {
    return this.repository.findMany(tenantId, userId, filters);
  }

  /** Executa a operação execute Paginated sobre o contexto informado. */
  executePaginated(
    tenantId: string,
    userId: string,
    filters: FinancialObligationFilters,
  ) {
    return this.repository.findManyPaginated(tenantId, userId, filters);
  }
}
