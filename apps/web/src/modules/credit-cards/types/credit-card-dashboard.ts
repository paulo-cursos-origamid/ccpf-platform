/** Define o contrato de dados usado por `CreditCardDashboardSummary`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export interface CreditCardDashboardSummary {
  totalLimit: string;
  committedLimit: string;
  availableLimit: string;
  openInvoiceCount: number;
  openInvoiceAmount: string;
}

/** Define o contrato de dados usado por `CreditCardDashboardMonthlyExpense`. */
export interface CreditCardDashboardMonthlyExpense {
  referenceMonth: string;
  totalAmount: string;
}

/** Define o contrato de dados usado por `CreditCardDashboardCard`. */
export interface CreditCardDashboardCard {
  id: string;
  name: string;
  brand: string;
  lastFourDigits: string | null;
  creditLimit: string;
  committedAmount: string;
  availableLimit: string;
  nextInvoice: {
    id: string;
    referenceMonth: string;
    dueDate: string;
    remainingAmount: string;
  } | null;
}

/** Define o contrato de dados usado por `CreditCardDashboardUpcomingInvoice`. */
export interface CreditCardDashboardUpcomingInvoice {
  id: string;
  creditCard: {
    id: string;
    name: string;
    brand: string;
    lastFourDigits: string | null;
  };
  referenceMonth: string;
  dueDate: string;
  remainingAmount: string;
}

/** Define o contrato de dados usado por `CreditCardDashboard`. */
export interface CreditCardDashboard {
  summary: CreditCardDashboardSummary;
  monthlyExpenses: CreditCardDashboardMonthlyExpense[];
  cards: CreditCardDashboardCard[];
  upcomingInvoices: CreditCardDashboardUpcomingInvoice[];
}
