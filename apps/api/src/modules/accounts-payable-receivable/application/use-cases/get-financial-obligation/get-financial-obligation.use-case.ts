import { Injectable } from '@nestjs/common';
import { FinancialObligationsApplicationService } from '../../financial-obligations-application.service';

/** Implementa o caso de uso Get Financial Obligation, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class GetFinancialObligationUseCase {
  constructor(
    private readonly obligations: FinancialObligationsApplicationService,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  execute(id: string, tenantId: string, userId: string) {
    return this.obligations.findObligation(id, tenantId, userId);
  }
}
