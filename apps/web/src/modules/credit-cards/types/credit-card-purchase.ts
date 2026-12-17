import type { CategoryDomain } from "@/modules/categories/types";

/** Define o contrato de dados usado por `CreateCreditCardPurchaseInput`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export interface CreateCreditCardPurchaseInput {
  title: string;
  totalAmount: string;
  purchaseDate: string;
  installmentCount: number;
  categoryId: string;
  categoryDomain?: CategoryDomain;
  subCategoryId?: string;
  description?: string;
}

/** Define o contrato de dados usado por `UpdateCreditCardPurchaseInput`. */
export interface UpdateCreditCardPurchaseInput {
  totalAmount: string;
  installmentCount: number;
}

/** Define o contrato de dados usado por `CreditCardPurchaseInstallment`. */
export interface CreditCardPurchaseInstallment {
  id: string;
  installmentNumber: number;
  amount: string;
  dueDate: string;
  invoice: {
    id: string;
    referenceMonth: string;
    closingDate: string;
    dueDate: string;
    status: "OPEN" | "CLOSED" | "PAID";
  };
}

/** Define o contrato de dados usado por `CreditCardPurchase`. */
export interface CreditCardPurchase {
  id: string;
  tenantId: string;
  userId: string;
  creditCardId: string;
  categoryId: string;
  subCategoryId: string | null;
  title: string;
  totalAmount: string;
  purchaseDate: string;
  installmentCount: number;
  description: string | null;
  installments: CreditCardPurchaseInstallment[];
  createdAt: string;
  updatedAt: string;
}
