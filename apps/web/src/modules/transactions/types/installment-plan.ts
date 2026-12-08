/** Define o tipo de dados usado por `InstallmentStatus`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export type InstallmentStatus = "PENDING" | "PAID" | "OVERDUE" | "CANCELED";

/** Define o contrato de dados usado por `Installment`. */
export interface Installment {
  id: string;
  installmentNumber: number;
  amount: number | string;
  dueDate: string;
  status: InstallmentStatus;
  paidAt: string | null;
}

/** Define o contrato de dados usado por `InstallmentPlan`. */
export interface InstallmentPlan {
  id: string;
  title: string;
  totalAmount: number | string;
  purchaseDate: string;
  installmentCount: number;
  firstDueDate: string;
  accountId: string;
  categoryId: string;
  subCategoryId?: string | null;
  description?: string | null;
  installments: Installment[];
}

/** Define o contrato de dados usado por `CreateInstallmentPlanInput`. */
export interface CreateInstallmentPlanInput {
  title: string;
  totalAmount: string;
  accountId: string;
  categoryId: string;
  subCategoryId?: string;
  purchaseDate: string;
  installmentCount: number;
  firstDueDate: string;
  description?: string;
}
