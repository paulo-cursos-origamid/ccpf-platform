"use client";
import { FormActions, FormSection } from "@/components/ui/forms";

import { useEffect, useState } from "react";
import { Button, CurrencyInput, Field, Input, Select, Switch, Textarea } from "@/components/ui/forms";
import { Modal } from "@/components/ui/overlay/Modal";
import { useAccounts } from "@/modules/accounts/hooks";
import { useCategories } from "@/modules/categories/hooks";
import { categoriesService } from "@/modules/categories/services/categories.service";
import type { CategoryDomain, SubCategory } from "@/modules/categories/types";
import { useCreditCards } from "@/modules/credit-cards/hooks";
import { creditCardsService } from "@/modules/credit-cards/services";
import { recurringBillsService } from "@/modules/recurring-bills/services/recurring-bills.service";
import { installmentPlansService } from "../../services/installment-plans.service";
import { transactionsService } from "../../services/transactions.service";
import type { CreateInstallmentPlanInput } from "../../types/installment-plan";
import type {
  FinancialPaymentMethod,
  Transaction,
  TransactionType,
} from "../../types/transaction";
import styles from "./CreateTransactionModal.module.scss";

type ExpenseRegistration = "COMMON" | "RECURRING" | "INSTALLMENT";
type InstallmentMethod = "BANK_ACCOUNT" | "CREDIT_CARD";

interface PaymentFormRow {
  accountId: string;
  paymentMethod: FinancialPaymentMethod | "";
  amount: number | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (transaction: Transaction) => void;
  initialType?: TransactionType;
  categoryDomain?: CategoryDomain;
}

export function CreateTransactionModal({
  open,
  onClose,
  onCreated,
  initialType = "EXPENSE",
  categoryDomain,
}: Props) {
  const [type, setType] = useState<TransactionType>(
    categoryDomain === "DOMESTIC" ? "EXPENSE" : initialType,
  );
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subCategoryId, setSubCategoryId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [expenseRegistration, setExpenseRegistration] =
    useState<ExpenseRegistration>("COMMON");
  const [paymentMethod, setPaymentMethod] =
    useState<FinancialPaymentMethod | "">("");
  const [paymentRows, setPaymentRows] = useState<PaymentFormRow[]>([
    { accountId: "", paymentMethod: "", amount: null },
    { accountId: "", paymentMethod: "", amount: null },
  ]);
  const [compositePayment, setCompositePayment] = useState(false);

  useEffect(() => {
    setPaymentMethod("");
    setCompositePayment(false);
  }, [type, expenseRegistration, open]);
  const [installmentMethod, setInstallmentMethod] =
    useState<InstallmentMethod>("BANK_ACCOUNT");
  const [firstDueDate, setFirstDueDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [installmentCount, setInstallmentCount] = useState("2");
  const [creditCardId, setCreditCardId] = useState("");
  const [dueDay, setDueDay] = useState(10);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { accounts } = useAccounts();
  const { categories } = useCategories(type, categoryDomain);
  const { cards: creditCards, loading: creditCardsLoading } = useCreditCards();
  const activeCreditCards = creditCards.filter(
    (card) => card.status === "ACTIVE",
  );
  const isCommonExpense =
    type === "EXPENSE" && expenseRegistration === "COMMON";

  const usesSplitPayments = isCommonExpense && compositePayment;

  const usesBankAccount =
    type === "INCOME" ||
    (isCommonExpense && !compositePayment) ||
    expenseRegistration === "RECURRING" ||
    (expenseRegistration === "INSTALLMENT" &&
      installmentMethod === "BANK_ACCOUNT");

  const showPaymentMethod =
    type === "INCOME" || (isCommonExpense && !compositePayment);

  const paymentRowsTotalCents = paymentRows.reduce(
    (total, row) => total + Math.round((row.amount ?? 0) * 100),
    0,
  );

  const installmentPreview = (() => {
    const parsedTotal = amount ?? 0;
    const count = Number(installmentCount);

    if (
      !Number.isFinite(parsedTotal) ||
      parsedTotal <= 0 ||
      !Number.isInteger(count) ||
      count < (installmentMethod === "BANK_ACCOUNT" ? 2 : 1) ||
      count > 120
    ) {
      return "";
    }

    const totalCents = Math.round(parsedTotal * 100);
    const baseCents = Math.floor(totalCents / count);
    const remainder = totalCents % count;
    const firstInstallmentCents =
      baseCents +
      (installmentMethod === "CREDIT_CARD" && remainder > 0 ? 1 : 0);

    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(firstInstallmentCents / 100);
  })();

  useEffect(() => {
    if (!open) return;
    setType(categoryDomain === "DOMESTIC" ? "EXPENSE" : initialType);
    setExpenseRegistration("COMMON");
    setInstallmentMethod("BANK_ACCOUNT");
    setFirstDueDate(new Date().toISOString().slice(0, 10));
    setInstallmentCount("2");
    setCreditCardId("");
  }, [open, initialType, categoryDomain]);

  useEffect(() => {
    let cancelled = false;

    async function loadSubCategories() {
      setSubCategories([]);
      setSubCategoryId("");

      if (!categoryId) return;

      try {
        const result = await categoriesService.listSubCategories(categoryId);
        if (!cancelled) setSubCategories(result);
      } catch {
        if (!cancelled) setSubCategories([]);
      }
    }

    void loadSubCategories();
    return () => {
      cancelled = true;
    };
  }, [categoryId]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const parsedAmount = amount ?? 0;

    if (!title.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Informe uma descrição e um valor válido.");
      return;
    }

    if (usesSplitPayments) {
      const hasInvalidPayment = paymentRows.length < 2 || paymentRows.some(
        (row) =>
          !row.accountId ||
          !row.paymentMethod ||
          !Number.isFinite(row.amount) ||
          (row.amount ?? 0) <= 0,
      );

      if (hasInvalidPayment) {
        setError("Informe a conta, a forma e um valor válido para cada pagamento.");
        return;
      }

      if (paymentRowsTotalCents !== Math.round(parsedAmount * 100)) {
        setError("A soma dos pagamentos deve ser exatamente igual ao valor da despesa.");
        return;
      }
    }

    if (
      (usesBankAccount && !accountId) ||
      !categoryId ||
      !date ||
      (showPaymentMethod && !paymentMethod)
    ) {
      setError(
        showPaymentMethod && !paymentMethod
          ? type === "INCOME"
            ? "Selecione a forma de recebimento."
            : "Selecione a forma de pagamento."
          : "Preencha a conta, a categoria e a data.",
      );
      return;
    }

    const parsedInstallmentCount = Number(installmentCount);
    if (type === "EXPENSE" && expenseRegistration === "INSTALLMENT") {
      const minimum = installmentMethod === "BANK_ACCOUNT" ? 2 : 1;
      if (
        !Number.isInteger(parsedInstallmentCount) ||
        parsedInstallmentCount < minimum ||
        parsedInstallmentCount > 120
      ) {
        setError(`Informe de ${minimum} a 120 parcelas.`);
        return;
      }
      if (
        installmentMethod === "BANK_ACCOUNT" &&
        (!firstDueDate || Number.isNaN(Date.parse(`${firstDueDate}T12:00:00`)))
      ) {
        setError("Informe uma data válida para o primeiro vencimento.");
        return;
      }
      if (installmentMethod === "CREDIT_CARD" && !creditCardId) {
        setError("Selecione um cartão de crédito.");
        return;
      }
    }

    setLoading(true);

    try {
      if (type === "EXPENSE" && expenseRegistration === "RECURRING") {
        await recurringBillsService.create({
          title: title.trim(),
          expectedAmount: parsedAmount.toFixed(2),
          accountId,
          categoryId,
          ...(subCategoryId ? { subCategoryId } : {}),
          frequency: "MONTHLY",
          dueDay,
          startDate: date,
          ...(description.trim() ? { description: description.trim() } : {}),
        });

        setTitle("");
        setAmount(null);
        setDescription("");
        setSubCategoryId("");
        setExpenseRegistration("COMMON");
        window.dispatchEvent(new Event("ccpf:recurring-bills-changed"));
        onClose();
        return;
      }

      if (
        type === "EXPENSE" &&
        expenseRegistration === "INSTALLMENT" &&
        installmentMethod === "BANK_ACCOUNT"
      ) {
        const plan: CreateInstallmentPlanInput = {
          title: title.trim(),
          totalAmount: parsedAmount.toFixed(2),
          accountId,
          categoryId,
          purchaseDate: date,
          firstDueDate,
          installmentCount: parsedInstallmentCount,
          ...(subCategoryId ? { subCategoryId } : {}),
          ...(description.trim() ? { description: description.trim() } : {}),
        };

        await installmentPlansService.create(plan);
        window.dispatchEvent(new Event("ccpf:financial-data-changed"));
        window.dispatchEvent(new Event("ccpf:installment-plans-changed"));
        setTitle("");
        setAmount(null);
        setDescription("");
        setSubCategoryId("");
        onClose();
        return;
      }

      if (
        type === "EXPENSE" &&
        expenseRegistration === "INSTALLMENT" &&
        installmentMethod === "CREDIT_CARD"
      ) {
        await creditCardsService.createPurchase(creditCardId, {
          title: title.trim(),
          totalAmount: parsedAmount.toFixed(2),
          purchaseDate: new Date(`${date}T12:00:00`).toISOString(),
          installmentCount: parsedInstallmentCount,
          categoryId,
          ...(subCategoryId ? { subCategoryId } : {}),
          ...(description.trim() ? { description: description.trim() } : {}),
          ...(categoryDomain ? { categoryDomain } : {}),
        });

        // Atualiza as telas que dependem das movimentações financeiras.
        window.dispatchEvent(new Event("ccpf:financial-data-changed"));

        setTitle("");
        setAmount(null);
        setDescription("");
        setSubCategoryId("");
        onClose();
        return;
      }

      const transaction = await transactionsService.create({
        title: title.trim(),
        amount: parsedAmount.toFixed(2),
        type,
        ...(usesSplitPayments
          ? {
              payments: paymentRows.map((row) => ({
                accountId: row.accountId,
                paymentMethod: row.paymentMethod as FinancialPaymentMethod,
                amount: (row.amount ?? 0).toFixed(2),
              })),
            }
          : {
              paymentMethod: paymentMethod as FinancialPaymentMethod,
              accountId,
            }),
        categoryId,
        ...(subCategoryId ? { subCategoryId } : {}),
        date: new Date(`${date}T12:00:00`).toISOString(),
        ...(description.trim() ? { description: description.trim() } : {}),
      });

      onCreated(transaction);
      setTitle("");
      setAmount(null);
      setDescription("");
      setSubCategoryId("");
      onClose();
    } catch (error) {
      console.error(
        "[CreateTransactionModal] Erro ao cadastrar transação:",
        error,
      );

      setError(
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível cadastrar a transação. Confira os dados e tente novamente.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => !loading && onClose()}
          title={type === "INCOME" ? "Nova receita" : "Nova despesa"}
      closeOnOverlayClick={!loading}
        >
      <form className={`${styles.form} ${type === "INCOME" ? styles.income : ""}`} onSubmit={handleSubmit}>
        <FormSection
          number="01"
          title={type === "INCOME" ? "Dados do recebimento" : "Dados da despesa"}
          description={type === "INCOME"
                  ? "Registre a entrada de dinheiro e identifique sua origem."
                  : "Identifique a despesa e escolha como deseja registrá-la."}
          variant="plain"
          className={styles.section}
          headerClassName={styles.sectionHeading}
        >


          {categoryDomain !== "DOMESTIC" && (
            <Field label="Tipo de movimentação" htmlFor="transaction-type" required>
              <Select
                id="transaction-type"
                value={type}
                onChange={(event) => {
                  const nextType = event.target.value as TransactionType;
                  setType(nextType);
                  setCategoryId("");
                  setSubCategoryId("");
                  setSubCategories([]);
                  if (nextType === "INCOME") setExpenseRegistration("COMMON");
                }}
                disabled={loading}
              >
                <option value="EXPENSE">Despesa</option>
                <option value="INCOME">Receita</option>
              </Select>
            </Field>
          )}

          <Field
            label="Descrição"
            htmlFor="transaction-title"
            helperText={
              type === "INCOME"
                ? "Informe a origem do dinheiro, como salário, serviço ou venda."
                : "Informe o que foi comprado ou qual despesa foi realizada."
            }
            required
          >
            <Input
              id="transaction-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={160}
              placeholder={type === "INCOME" ? "Ex.: Salário mensal" : "Ex.: Compra no mercado"}
              disabled={loading}
              required
            />
          </Field>

          {type === "EXPENSE" && (
            <fieldset className={styles.expenseRegistration}>
              <legend>Como deseja registrar esta despesa?</legend>
              <div className={styles.expenseRegistrationOptions}>
                {(
                  [
                    [
                      "COMMON",
                      "Despesa comum",
                      "Registrar a transação e atualizar o saldo.",
                    ],
                    [
                      "RECURRING",
                      "Conta recorrente",
                      "Planejar vencimentos e confirmar cada pagamento.",
                    ],
                    [
                      "INSTALLMENT",
                      "Compra parcelada",
                      "Planejar parcelas no cartão ou boleto/carnê.",
                    ],
                  ] as const
                ).map(([value, label, descriptionText]) => (
                  <label
                    key={value}
                    className={`${styles.expenseRegistrationOption} ${expenseRegistration === value ? styles.expenseRegistrationSelected : ""}`}
                  >
                    <input
                      type="radio"
                      name="expense-registration"
                      value={value}
                      checked={expenseRegistration === value}
                      onChange={() => setExpenseRegistration(value)}
                      disabled={loading}
                    />
                    <span>
                      <strong>{label}</strong>
                      <small>{descriptionText}</small>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className={styles.row}>
            <Field
              label={
                type === "INCOME"
                  ? "Valor recebido (R$)"
                  : expenseRegistration === "INSTALLMENT"
                    ? "Valor total da compra (R$)"
                    : "Valor da despesa (R$)"
              }
              htmlFor="transaction-amount"
              required
            >
              <CurrencyInput
                id="transaction-amount"
                name="amount"
                value={amount}
                onChange={setAmount}
                currency="BRL"
                placeholder="R$ 0,00"
                disabled={loading}
                required
              />
            </Field>

            <Field
              label={
                expenseRegistration === "INSTALLMENT"
                  ? "Data da compra"
                  : type === "INCOME"
                    ? "Data do recebimento"
                    : "Data da despesa"
              }
              htmlFor="transaction-date"
              required
            >
              <Input
                id="transaction-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                disabled={loading}
                required
              />
            </Field>
          </div>
        </FormSection>

        <FormSection
          number="02"
          title={type === "INCOME" ? "Destino do recebimento" : "Pagamento e planejamento"}
          description={type === "INCOME"
                  ? "Escolha a conta que receberá o dinheiro e como ele foi recebido."
                  : "Configure a conta, a forma de pagamento ou as condições da despesa."}
          variant="plain"
          className={styles.section}
          headerClassName={styles.sectionHeading}
        >


          {isCommonExpense && (
            <div className={styles.configurationCard}>
              <Switch
                checked={compositePayment}
                onChange={(event) => setCompositePayment(event.target.checked)}
                disabled={loading}
                label="Dividir pagamento entre contas ou métodos"
              />
              <p>
                Ative esta opção somente quando precisar dividir o valor da
                despesa em dois ou mais pagamentos.
              </p>
            </div>
          )}

          {usesSplitPayments ? (
            <div className={styles.configurationCard}>
              <div>
                <strong>Divisão dos pagamentos</strong>
                <p>Adicione cada forma de pagamento e selecione a conta correspondente.</p>
              </div>

              {paymentRows.map((row, index) => (
                <div className={styles.configurationCard} key={index}>
                  <strong>Pagamento {index + 1}</strong>

                  <Field label="Conta financeira" htmlFor={`payment-account-${index}`} required>
                    <Select
                      id={`payment-account-${index}`}
                      value={row.accountId}
                      onChange={(event) =>
                        setPaymentRows((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, accountId: event.target.value }
                              : item,
                          ),
                        )
                      }
                      disabled={loading}
                      required
                    >
                      <option value="">Selecione uma conta</option>
                      {accounts
                        .filter((account) => account.status === "ACTIVE")
                        .map((account) => (
                          <option key={account.id} value={account.id}>
                            {account.name}
                          </option>
                        ))}
                    </Select>
                  </Field>

                  <Field label="Forma de pagamento" htmlFor={`payment-method-${index}`} required>
                    <Select
                      id={`payment-method-${index}`}
                      value={row.paymentMethod}
                      onChange={(event) =>
                        setPaymentRows((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, paymentMethod: event.target.value as FinancialPaymentMethod | "" }
                              : item,
                          ),
                        )
                      }
                      disabled={loading}
                      required
                    >
                      <option value="">Selecione uma opção</option>
                      <option value="CASH">Dinheiro</option>
                      <option value="PIX">Pix</option>
                      <option value="BANK_SLIP">Boleto</option>
                      <option value="DEBIT_CARD">Cartão de débito</option>
                    </Select>
                  </Field>

                  <Field label="Valor deste pagamento (R$)" htmlFor={`payment-amount-${index}`} required>
                    <CurrencyInput
                      id={`payment-amount-${index}`}
                      value={row.amount}
                      onChange={(value) =>
                        setPaymentRows((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, amount: value } : item,
                          ),
                        )
                      }
                      currency="BRL"
                      placeholder="R$ 0,00"
                      disabled={loading}
                      required
                    />
                  </Field>

                  {paymentRows.length > 2 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setPaymentRows((current) =>
                          current.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                      disabled={loading}
                    >
                      Remover pagamento
                    </Button>
                  )}
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setPaymentRows((current) => [
                    ...current,
                    { accountId: "", paymentMethod: "", amount: null },
                  ])
                }
                disabled={loading}
              >
                Adicionar pagamento
              </Button>

              <p>
                Total distribuído:{" "}
                <strong>
                  {new Intl.NumberFormat("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  }).format(paymentRowsTotalCents / 100)}
                </strong>
                {" / "}
                {new Intl.NumberFormat("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }).format((amount ?? 0))}
              </p>
            </div>
          ) : usesBankAccount && (
            <Field label={type === "INCOME" ? "Conta de destino" : "Conta de pagamento"} htmlFor="transaction-account" required>
              <Select
                id="transaction-account"
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                disabled={loading}
                required
              >
                <option value="">Selecione uma conta</option>
                {accounts
                  .filter((account) => account.status === "ACTIVE")
                  .map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
              </Select>
            </Field>
          )}

          {showPaymentMethod && (
            <Field
              label={type === "INCOME" ? "Forma de recebimento" : "Forma de pagamento"}
              htmlFor="transaction-payment-method"
              required
            >
              <Select
                id="transaction-payment-method"
                value={paymentMethod}
                onChange={(event) =>
                  setPaymentMethod(event.target.value as FinancialPaymentMethod | "")
                }
                disabled={loading}
                required
              >
                <option value="">Selecione uma opção</option>
                <option value="CASH">Dinheiro</option>
                <option value="PIX">Pix</option>
                <option value="BANK_SLIP">Boleto</option>
                <option value="DEBIT_CARD">Cartão de débito</option>
              </Select>
            </Field>
          )}

          {type === "EXPENSE" && expenseRegistration === "RECURRING" && (
            <div className={styles.configurationCard}>
              <Field
                label="Dia do vencimento mensal"
                htmlFor="recurring-due-day"
                helperText="Dia em que cada ocorrência mensal deverá vencer."
                required
              >
                <Input
                  id="recurring-due-day"
                  type="number"
                  min={1}
                  max={31}
                  value={dueDay}
                  onChange={(event) => setDueDay(Number(event.target.value))}
                  disabled={loading}
                  required
                />
              </Field>
              <p>
                A recorrência será cadastrada sem movimentar o saldo. Cada
                ocorrência deverá ser confirmada quando for paga.
              </p>
            </div>
          )}

          {type === "EXPENSE" && expenseRegistration === "INSTALLMENT" && (
            <>
              <fieldset className={styles.installmentMethod}>
                <legend>Modalidade da compra parcelada</legend>
                <div className={styles.installmentMethodOptions}>
                  <label
                    className={
                      installmentMethod === "BANK_ACCOUNT"
                        ? styles.installmentMethodSelected
                        : ""
                    }
                  >
                    <input
                      type="radio"
                      name="installment-method"
                      value="BANK_ACCOUNT"
                      checked={installmentMethod === "BANK_ACCOUNT"}
                      onChange={() => setInstallmentMethod("BANK_ACCOUNT")}
                      disabled={loading}
                    />
                    <span>
                      <strong>Boleto / carnê</strong>
                      <small>Parcelas vinculadas à conta financeira.</small>
                    </span>
                  </label>
                  <label
                    className={
                      installmentMethod === "CREDIT_CARD"
                        ? styles.installmentMethodSelected
                        : ""
                    }
                  >
                    <input
                      type="radio"
                      name="installment-method"
                      value="CREDIT_CARD"
                      checked={installmentMethod === "CREDIT_CARD"}
                      onChange={() => setInstallmentMethod("CREDIT_CARD")}
                      disabled={loading}
                    />
                    <span>
                      <strong>Cartão de crédito</strong>
                      <small>Parcelas distribuídas nas faturas do cartão.</small>
                    </span>
                  </label>
                </div>
              </fieldset>

              {installmentMethod === "CREDIT_CARD" ? (
                <Field
                  label="Cartão de crédito"
                  htmlFor="transaction-credit-card"
                  required
                >
                  <Select
                    id="transaction-credit-card"
                    value={creditCardId}
                    onChange={(event) => setCreditCardId(event.target.value)}
                    disabled={loading || creditCardsLoading}
                    required
                  >
                    <option value="">Selecione um cartão</option>
                    {activeCreditCards.map((card) => (
                      <option key={card.id} value={card.id}>
                        {card.name}
                        {card.lastFourDigits
                          ? ` •••• ${card.lastFourDigits}`
                          : ""}
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : (
                <Field
                  label="Primeiro vencimento"
                  htmlFor="installment-first-due-date"
                  required
                >
                  <Input
                    id="installment-first-due-date"
                    type="date"
                    value={firstDueDate}
                    onChange={(event) => setFirstDueDate(event.target.value)}
                    disabled={loading}
                    required
                  />
                </Field>
              )}

              <div className={styles.row}>
                <Field
                  label={
                    installmentMethod === "CREDIT_CARD"
                      ? "Quantidade de parcelas (1 a 120)"
                      : "Quantidade de parcelas (2 a 120)"
                  }
                  htmlFor="transaction-installment-count"
                  required
                >
                  <Input
                    id="transaction-installment-count"
                    type="number"
                    min={installmentMethod === "CREDIT_CARD" ? 1 : 2}
                    max={120}
                    step={1}
                    value={installmentCount}
                    onChange={(event) => setInstallmentCount(event.target.value)}
                    disabled={loading}
                    required
                  />
                </Field>

                <Field
                  label="Valor estimado por parcela"
                  htmlFor="transaction-installment-preview"
                >
                  <Input
                    id="transaction-installment-preview"
                    value={installmentPreview}
                    readOnly
                    placeholder="Informe o valor total e as parcelas"
                  />
                </Field>
              </div>
            </>
          )}
        </FormSection>

        <FormSection
          number="03"
          title={type === "INCOME" ? "Classificação da receita" : "Classificação da despesa"}
          description={type === "INCOME"
                  ? "Classifique a origem da receita para facilitar o acompanhamento."
                  : "Organize as despesas para facilitar consultas e relatórios."}
          variant="plain"
          className={styles.section}
          headerClassName={styles.sectionHeading}
        >


          <Field label={type === "INCOME" ? "Categoria da receita" : "Categoria da despesa"} htmlFor="transaction-category" required>
            <Select
              id="transaction-category"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              disabled={loading}
              required
            >
              <option value="">Selecione uma categoria</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>

          {subCategories.length > 0 && (
            <Field label="Subcategoria" htmlFor="transaction-subcategory">
              <Select
                id="transaction-subcategory"
                value={subCategoryId}
                onChange={(event) => setSubCategoryId(event.target.value)}
                disabled={loading}
              >
                <option value="">Nenhuma</option>
                {subCategories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </FormSection>

        <FormSection
          number="04"
          title={type === "INCOME" ? "Detalhes do recebimento" : "Informações adicionais"}
          description={type === "INCOME"
                  ? "Adicione informações sobre a origem ou referência do recebimento."
                  : "Inclua observações que ajudem a identificar esta movimentação."}
          variant="plain"
          className={styles.section}
          headerClassName={styles.sectionHeading}
        >


          <Field
            label={type === "INCOME" ? "Detalhes ou observações" : "Observações"}
            htmlFor="transaction-description"
            helperText="Campo opcional."
          >
            <Textarea
              id="transaction-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={2000}
              rows={3}
              placeholder={type === "INCOME" ? "Ex.: Referência do pagamento ou origem da receita." : "Referências, detalhes da compra ou outras informações."}
              disabled={loading}
            />
          </Field>
        </FormSection>

        <aside className={styles.preview} aria-live="polite">
          <div className={styles.previewHeader}>
            <div>
              <span>RESUMO</span>
              <h3>{type === "INCOME" ? "Confira sua receita" : "Confira sua despesa"}</h3>
            </div>
            <strong>
              {new Intl.NumberFormat("pt-BR", {
                style: "currency",
                currency: "BRL",
              }).format(amount ?? 0)}
            </strong>
          </div>

          <p className={styles.previewTitle}>
            {title.trim() || "Descrição não preenchida"}
          </p>

          <div className={styles.previewDetails}>
            <span>
              <strong>Tipo de registro</strong>
              {type === "INCOME"
                ? "Receita"
                : expenseRegistration === "COMMON"
                  ? "Despesa comum"
                  : expenseRegistration === "RECURRING"
                    ? "Conta recorrente"
                    : "Compra parcelada"}
            </span>
            <span>
              <strong>Data</strong>
              {date
                ? new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR")
                : "Não informada"}
            </span>
            <span>
              <strong>
                {type === "INCOME"
                  ? "Conta de destino"
                  : isCommonExpense
                    ? "Conta de pagamento"
                    : "Conta ou cartão"}
              </strong>
              {usesSplitPayments
                ? [...new Set(paymentRows.map((row) => accounts.find((account) => account.id === row.accountId)?.name).filter(Boolean))].join(", ") || "Contas não selecionadas"
                : usesBankAccount
                  ? accounts.find((account) => account.id === accountId)?.name ?? "Não selecionada"
                  : activeCreditCards.find((card) => card.id === creditCardId)?.name ?? "Não selecionado"}
            </span>
            <span>
              <strong>{type === "INCOME" ? "Categoria da receita" : "Categoria da despesa"}</strong>
              {categories.find((category) => category.id === categoryId)?.name ??
                "Não selecionada"}
            </span>
            {usesSplitPayments && (
              <span>
                <strong>Formas de pagamento</strong>
                {paymentRows.map((row) =>
                  row.paymentMethod === "CASH"
                    ? "Dinheiro"
                    : row.paymentMethod === "PIX"
                      ? "Pix"
                      : row.paymentMethod === "BANK_SLIP"
                        ? "Boleto"
                        : row.paymentMethod === "DEBIT_CARD"
                          ? "Cartão de débito"
                          : "Não selecionada",
                ).join(", ")}
              </span>
            )}
            {showPaymentMethod && (
              <span>
                <strong>{type === "INCOME" ? "Forma de recebimento" : "Forma de pagamento"}</strong>
                {paymentMethod === "CASH"
                  ? "Dinheiro"
                  : paymentMethod === "PIX"
                    ? "Pix"
                    : paymentMethod === "BANK_SLIP"
                      ? "Boleto"
                      : paymentMethod === "DEBIT_CARD"
                        ? "Cartão de débito"
                        : "Não selecionada"}
              </span>
            )}
            {type === "EXPENSE" && expenseRegistration === "RECURRING" && (
              <span>
                <strong>Vencimento mensal</strong>
                Todo dia {dueDay}
              </span>
            )}
            {type === "EXPENSE" && expenseRegistration === "INSTALLMENT" && (
              <>
                <span>
                  <strong>Parcelamento</strong>
                  {installmentCount} parcelas
                </span>
                <span>
                  <strong>Valor estimado da parcela</strong>
                  {installmentPreview || "Aguardando valores válidos"}
                </span>
                {installmentMethod === "BANK_ACCOUNT" && (
                  <span>
                    <strong>Primeiro vencimento</strong>
                    {firstDueDate
                      ? new Date(`${firstDueDate}T12:00:00`).toLocaleDateString("pt-BR")
                      : "Não informado"}
                  </span>
                )}
              </>
            )}
          </div>
        </aside>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <FormActions className={styles.actions}>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            loading={loading}
            disabled={
              loading ||
              (type === "EXPENSE" &&
                expenseRegistration === "INSTALLMENT" &&
                installmentMethod === "CREDIT_CARD" &&
                creditCardsLoading)
            }
          >
            {type === "EXPENSE" && expenseRegistration === "RECURRING"
              ? "Cadastrar recorrência"
              : type === "EXPENSE" && expenseRegistration === "INSTALLMENT"
                ? installmentMethod === "CREDIT_CARD"
                  ? "Registrar compra no cartão"
                  : "Planejar parcelas"
                : type === "INCOME"
                  ? "Salvar receita"
                  : "Salvar despesa"}
          </Button>
        </FormActions>
      </form>
    </Modal>
  );
}
