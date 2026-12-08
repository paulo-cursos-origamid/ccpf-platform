import { InvoiceInstallmentEntity } from '../entities/invoice-installment.entity';

/** Implementa o acesso persistente relacionado a Invoice Installment, encapsulando consultas e comandos. */
export abstract class InvoiceInstallmentRepository {
  /** Cria a ocorrência a partir dos dados fornecidos e devolve a entidade resultante. */
  abstract create(
    installment: InvoiceInstallmentEntity,
  ): Promise<InvoiceInstallmentEntity>;

  /** Cria many após validar os dados recebidos. */
  abstract createMany(
    installments: InvoiceInstallmentEntity[],
  ): Promise<InvoiceInstallmentEntity[]>;

  /** Executa a operação find By Id sobre o contexto informado. */
  abstract findById(id: string): Promise<InvoiceInstallmentEntity | null>;

  /** Executa a operação find By Invoice sobre o contexto informado. */
  abstract findByInvoice(
    invoiceId: string,
  ): Promise<InvoiceInstallmentEntity[]>;

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(
    installment: InvoiceInstallmentEntity,
  ): Promise<InvoiceInstallmentEntity>;
}
