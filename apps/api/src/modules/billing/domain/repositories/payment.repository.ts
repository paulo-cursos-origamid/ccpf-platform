import { PaymentEntity } from '../entities/payment.entity';

/** Implementa o acesso persistente relacionado a Payment, encapsulando consultas e comandos. */
export abstract class PaymentRepository {
  /** Cria a ocorrência a partir dos dados fornecidos e devolve a entidade resultante. */
  abstract create(payment: PaymentEntity): Promise<PaymentEntity>;

  /** Executa a operação find By Id sobre o contexto informado. */
  abstract findById(id: string): Promise<PaymentEntity | null>;

  /** Executa a operação find By Reference sobre o contexto informado. */
  abstract findByReference(reference: string): Promise<PaymentEntity | null>;

  /** Executa a operação find By Installment sobre o contexto informado. */
  abstract findByInstallment(installmentId: string): Promise<PaymentEntity[]>;

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(payment: PaymentEntity): Promise<PaymentEntity>;
}
