import { api } from "@/lib/api/client";
import type { FinancialHistoryItem } from "../types/financial-history";
import type { CategoryDomain } from "@/modules/categories/types";
import type { PaymentMethodsSummary } from "../types/payment-method-summary";
import type {
  CreateTransactionInput,
  Transaction,
  TransactionDetails,
  TransactionType,
  Transfer,
} from "../types/transaction";

export interface MonthlyClosingBalance {
  month: string;
  currency: string;
  closingBalance: number;
}

class TransactionsService {
  listFinancialHistory() {
    return api.get<FinancialHistoryItem[]>("/transactions/history");
  }

  list(type?: TransactionType, month?: string, domain?: CategoryDomain) {
    const params = new URLSearchParams();
    if (type) params.set("type", type);
    if (month) params.set("month", month);
    if (domain) params.set("domain", domain);

    const query = params.toString();
    return api.get<Transaction[]>(`/transactions${query ? `?${query}` : ""}`);
  }

  get(id: string) {
    return api.get<TransactionDetails>(`/transactions/${id}`);
  }

  create(data: CreateTransactionInput) {
    return api.post<Transaction>("/transactions", data);
  }

  getPaymentMethodsSummary(month?: string) {
    const query = month ? `?month=${encodeURIComponent(month)}` : "";
    return api.get<PaymentMethodsSummary>(
      `/transactions/payment-methods-summary${query}`,
    );
  }

  getMonthlyClosingBalance(month: string) {
    return api.get<MonthlyClosingBalance>(
      `/transactions/closing-balance?month=${encodeURIComponent(month)}`,
    );
  }

  getTransfer(id: string) {
    return api.get<Transfer>(`/transactions/transfers/${id}`);
  }

  listTransfers() {
    return api.get<Transfer[]>("/transactions/transfers");
  }

  reverseTransaction(id: string) {
    return api.post<unknown>(`/transactions/${id}/reverse`, {});
  }

  reverseTransfer(id: string) {
    return api.post<unknown>(`/transactions/transfers/${id}/reverse`, {});
  }

  createTransfer(data: {
    fromAccountId: string;
    toAccountId: string;
    amount: string;
    description?: string;
  }) {
    return api.post<unknown>("/transactions/transfers", data);
  }
}

export const transactionsService = new TransactionsService();
