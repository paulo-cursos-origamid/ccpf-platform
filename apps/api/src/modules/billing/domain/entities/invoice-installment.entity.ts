import { InvoiceInstallmentStatus } from '../enums/invoice-installment-status.enum';

/**
 * Representa uma parcela individual de uma Invoice.
 *
 * Responsabilidade:
 * - guardar valor e vencimento da parcela;
 * - controlar o estado financeiro individual;
 * - permitir que uma Invoice possua várias obrigações
 *   independentes de pagamento.
 */
export class InvoiceInstallmentEntity {
  constructor(
    public readonly id: string,
    public readonly invoiceId: string,
    public readonly number: number,
    public readonly totalCount: number,
    public readonly amount: number,
    public readonly currency: string,
    public readonly dueAt: Date,
    public status: InvoiceInstallmentStatus,
    public paidAt: Date | null,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {}

  get isPending(): boolean {
    return this.status === InvoiceInstallmentStatus.PENDING;
  }

  get isPaid(): boolean {
    return this.status === InvoiceInstallmentStatus.PAID;
  }

  get isOverdue(): boolean {
    return this.status === InvoiceInstallmentStatus.OVERDUE;
  }

  /** Executa a operação mark As Paid sobre o contexto informado. */
  markAsPaid(paidAt: Date = new Date()): void {
    this.status = InvoiceInstallmentStatus.PAID;
    this.paidAt = paidAt;
    this.updatedAt = paidAt;
  }

  /** Executa a operação mark As Overdue sobre o contexto informado. */
  markAsOverdue(updatedAt: Date = new Date()): void {
    this.status = InvoiceInstallmentStatus.OVERDUE;
    this.updatedAt = updatedAt;
  }

  /** Cancela a ocorrência, respeitando as regras de estado vigentes. */
  cancel(updatedAt: Date = new Date()): void {
    this.status = InvoiceInstallmentStatus.CANCELLED;
    this.paidAt = null;
    this.updatedAt = updatedAt;
  }
}
