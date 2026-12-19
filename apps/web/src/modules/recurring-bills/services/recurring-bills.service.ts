import { api } from "@/lib/api/client";
import type { CategoryDomain } from "@/modules/categories/types";
import type {
  CreateRecurringBillInput,
  RecurringBill,
  PayRecurringBillInput,
  UpdateRecurringBillInput,
} from "../types/recurring-bill";

class RecurringBillsService {
  list(domain?: CategoryDomain) {
    const query = domain ? `?domain=${encodeURIComponent(domain)}` : "";
    return api.get<RecurringBill[]>(`/recurring-bills${query}`);
  }

  create(data: CreateRecurringBillInput) {
    return api.post<unknown>("/recurring-bills", data);
  }

  generate(id: string) {
    return api.post<unknown>(`/recurring-bills/${id}/generate`, {});
  }

  update(id: string, data: UpdateRecurringBillInput) {
    return api.patch<unknown>(`/recurring-bills/${id}`, data);
  }

  pay(
    billId: string,
    occurrenceId: string,
    data: PayRecurringBillInput,
  ) {
    return api.post<unknown>(
      `/recurring-bills/${billId}/occurrences/${occurrenceId}/pay`,
      data,
    );
  }
}

export const recurringBillsService = new RecurringBillsService();
