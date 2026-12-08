import { Injectable, NotFoundException } from "@nestjs/common";
import { FinancialObligationSourceType } from "../../../../accounts-payable-receivable/domain/enums/financial-obligation-source-type.enum";
import { FinancialPaymentMethod } from "../../../../accounts-payable-receivable/domain/enums/financial-payment-method.enum";
import { FinancialObligationRepository } from "../../../../accounts-payable-receivable/domain/repositories/financial-obligation.repository";
import { SettleFinancialObligationUseCase } from "../../../../accounts-payable-receivable/application/use-cases/settle-financial-obligation/settle-financial-obligation.use-case";

/** Dados recebidos pela operação Pay Credit Card Invoice. */
export interface PayCreditCardInvoiceInput {
  paymentMethod: FinancialPaymentMethod;
  invoiceId: string;
  tenantId: string;
  userId: string;
  accountId: string;
  settledAt: Date;
  principalAmount?: string;
  interestAmount?: string;
  feeAmount?: string;
  discountAmount?: string;
  description?: string;
}

/** Implementa o caso de uso Pay Credit Card Invoice, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class PayCreditCardInvoiceUseCase {
  constructor(
    private readonly obligationRepository: FinancialObligationRepository,
    private readonly settleObligation: SettleFinancialObligationUseCase,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: PayCreditCardInvoiceInput) {
    const obligation = await this.obligationRepository.findBySource(
      input.tenantId,
      input.userId,
      FinancialObligationSourceType.CREDIT_CARD_INVOICE,
      input.invoiceId,
    );

    if (!obligation) {
      throw new NotFoundException(
        'Obrigação financeira da fatura não encontrada neste Espaço.',
      );
    }

    return this.settleObligation.execute({
      id: obligation.id,
      tenantId: input.tenantId,
      userId: input.userId,
      accountId: input.accountId,
      settledAt: input.settledAt,
      paymentMethod: input.paymentMethod,
      principalAmount: input.principalAmount,
      interestAmount: input.interestAmount,
      feeAmount: input.feeAmount,
      discountAmount: input.discountAmount,
      description: input.description,
    });
  }
}
