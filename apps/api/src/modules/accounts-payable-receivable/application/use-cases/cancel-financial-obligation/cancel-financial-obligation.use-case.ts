import { ConflictException, Injectable } from '@nestjs/common';
import { FinancialObligationStatus } from '../../../domain/enums/financial-obligation-status.enum';
import { FinancialObligationSourceType } from '../../../domain/enums/financial-obligation-source-type.enum';
import { FinancialObligationRepository } from '../../../domain/repositories/financial-obligation.repository';
import { FinancialObligationsApplicationService } from '../../financial-obligations-application.service';

/** Implementa o caso de uso Cancel Financial Obligation, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class CancelFinancialObligationUseCase {
  constructor(
    private readonly obligations: FinancialObligationsApplicationService,
    private readonly repository: FinancialObligationRepository,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(id: string, tenantId: string, userId: string) {
    const obligation = await this.obligations.findObligation(
      id,
      tenantId,
      userId,
    );
    if (obligation.status !== FinancialObligationStatus.PENDING) {
      throw new ConflictException(
        'Somente compromissos pendentes podem ser cancelados.',
      );
    }
    if (
      obligation.sourceType ===
      FinancialObligationSourceType.CREDIT_CARD_INVOICE
    ) {
      await this.obligations.assertTenantWriteAccess(tenantId, userId);
    } else {
      if (!obligation.accountId) {
        throw new ConflictException(
          'A conta de referência não está disponível para cancelamento.',
        );
      }

      await this.obligations.assertAccountAccess(
        obligation.accountId,
        tenantId,
        userId,
      );
    }
    this.obligations.fromDomain(() => obligation.cancel());
    await this.repository.cancel(obligation);
    return obligation;
  }
}
