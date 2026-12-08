/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
import type { FinancialObligation } from "@/modules/accounts-payable-receivable/types";

/** Define o tipo de dados usado por `CreditCardInvoicePaymentResult`. */
export type CreditCardInvoicePaymentResult = Omit<
  FinancialObligation,
  "accountId" | "categoryId"
> & {
  accountId: string | null;
  categoryId: string | null;
};
