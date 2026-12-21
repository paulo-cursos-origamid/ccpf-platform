/** Define o tipo de dados usado por `CreditCardBrand`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export type CreditCardBrand =
  | "VISA"
  | "MASTERCARD"
  | "ELO"
  | "AMEX"
  | "HIPERCARD"
  | "OTHER";

/** Define o tipo de dados usado por `CreditCardStatus`. */
export type CreditCardStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";

/** Define o contrato de dados usado por `CreditCard`. */
export interface CreditCard {
  id: string;
  tenantId: string;
  name: string;
  brand: CreditCardBrand;
  lastFourDigits: string | null;
  creditLimit: number;
  closingDay: number;
  dueDay: number;
  status: CreditCardStatus;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

/** Define o contrato de dados usado por `CreateCreditCardInput`. */
export interface CreateCreditCardInput {
  name: string;
  brand: CreditCardBrand;
  lastFourDigits?: string | null;
  creditLimit: number;
  closingDay: number;
  dueDay: number;
}

/** Define o tipo de dados usado por `UpdateCreditCardInput`. */
export type UpdateCreditCardInput = Partial<CreateCreditCardInput>;
