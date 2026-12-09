/** Define o tipo de dados usado por `PaymentMethod`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export type PaymentMethod =
  | "CASH"
  | "PIX"
  | "BANK_SLIP"
  | "DEBIT_CARD"
  | "CREDIT_CARD";

/** Define o contrato de dados usado por `PaymentMethodSummaryItem`. */
export interface PaymentMethodSummaryItem {
  paymentMethod: PaymentMethod | null;
  totalAmount: number | string;
  percentage: number;
}

/** Define o contrato de dados usado por `PaymentMethodsSummary`. */
export interface PaymentMethodsSummary {
  month: string;
  totalAmount: number | string;
  methods: PaymentMethodSummaryItem[];
}
