"use client";

/**
 * Workspace do domínio Doméstico.
 *
 * Reutiliza transações, obrigações, categorias, recorrências e cartões
 * dos módulos financeiros compartilhados. O domínio não mantém
 * armazenamento financeiro próprio.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/ui/overlay/Modal";
import {
  Button,
  CurrencyInput,
  Field,
  Input,
  Select,
  Textarea,
} from "@/components/ui/forms";
import { useAccounts } from "@/modules/accounts/hooks";
import { useCategories } from "@/modules/categories/hooks/client/useCategories";
import { useTransactions } from "@/modules/transactions/hooks/client/useTransactions";
import { useFinancialObligations } from "@/modules/accounts-payable-receivable/hooks/client/useFinancialObligations";
import { financialObligationsService } from "@/modules/accounts-payable-receivable/services/financial-obligations.service";
import { recurringBillsService } from "@/modules/recurring-bills/services/recurring-bills.service";
import { CreateTransactionModal } from "@/modules/transactions/components/client/CreateTransactionModal";
import type { RecurringBill } from "@/modules/recurring-bills/types/recurring-bill";
import styles from "./DomesticWorkspace.module.scss";

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function todayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function currentMonth() {
  return todayDate().slice(0, 7);
}

function amount(value: string | number | null | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Data indisponível"
    : date.toLocaleDateString("pt-BR");
}

export function DomesticWorkspace() {
  const [month, setMonth] = useState(currentMonth());
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [obligationModalOpen, setObligationModalOpen] = useState(false);

  const [obligationTitle, setObligationTitle] = useState("");
  const [obligationCounterparty, setObligationCounterparty] = useState("");
  const [obligationAmount, setObligationAmount] = useState<number | null>(null);
  const [obligationDueDate, setObligationDueDate] = useState(todayDate());
  const [obligationAccountId, setObligationAccountId] = useState("");
  const [obligationCategoryId, setObligationCategoryId] = useState("");
  const [obligationDescription, setObligationDescription] = useState("");
  const [obligationSaving, setObligationSaving] = useState(false);
  const [obligationError, setObligationError] = useState("");

  const [recurringBills, setRecurringBills] = useState<RecurringBill[]>([]);
  const [recurringLoading, setRecurringLoading] = useState(true);

  const {
    transactions,
    loading: transactionsLoading,
    loadTransactions,
  } = useTransactions("EXPENSE", month, "DOMESTIC");

  const {
    categories,
    loading: categoriesLoading,
  } = useCategories("EXPENSE", "DOMESTIC");

  const { accounts } = useAccounts();

  const {
    obligations,
    summary,
    loading: obligationsLoading,
    load: loadObligations,
  } = useFinancialObligations({
    type: "PAYABLE",
    page: 1,
    limit: 8,
    domain: "DOMESTIC",
  });

  // Contas arquivadas ou inativas não podem receber novos compromissos.
  const activeAccounts = useMemo(
    () =>
      accounts.filter(
        (account) => account.status === "ACTIVE" && !account.archivedAt,
      ),
    [accounts],
  );

  const refreshRecurringBills = useCallback(async () => {
    setRecurringLoading(true);

    try {
      const result = await recurringBillsService.list("DOMESTIC");
      setRecurringBills(result.filter((bill) => bill.isActive));
    } catch {
      setRecurringBills([]);
    } finally {
      setRecurringLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshRecurringBills();
  }, [refreshRecurringBills]);

  // Os cadastros do modal compartilhado disparam estes eventos após salvar.
  useEffect(() => {
    const refreshFinancialData = () => {
      void loadTransactions();
      void loadObligations();
    };

    const refreshRecurringData = () => {
      void refreshRecurringBills();
    };

    window.addEventListener(
      "ccpf:financial-data-changed",
      refreshFinancialData,
    );
    window.addEventListener(
      "ccpf:installment-plans-changed",
      refreshFinancialData,
    );
    window.addEventListener(
      "ccpf:recurring-bills-changed",
      refreshRecurringData,
    );

    return () => {
      window.removeEventListener(
        "ccpf:financial-data-changed",
        refreshFinancialData,
      );
      window.removeEventListener(
        "ccpf:installment-plans-changed",
        refreshFinancialData,
      );
      window.removeEventListener(
        "ccpf:recurring-bills-changed",
        refreshRecurringData,
      );
    };
  }, [loadTransactions, loadObligations, refreshRecurringBills]);

  const totalExpenses = useMemo(
    () =>
      transactions.reduce(
        (total, transaction) => total + amount(transaction.amount),
        0,
      ),
    [transactions],
  );

  async function handleCreateObligation(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setObligationError("");

    const parsedAmount = obligationAmount ?? 0;

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setObligationError("Informe um valor válido para o compromisso.");
      return;
    }

    if (!obligationAccountId || !obligationCategoryId) {
      setObligationError("Selecione a conta e a categoria da despesa.");
      return;
    }

    setObligationSaving(true);

    try {
      await financialObligationsService.create({
        type: "PAYABLE",
        title: obligationTitle.trim(),
        amount: parsedAmount.toFixed(2),
        ...(obligationCounterparty.trim()
          ? { counterparty: obligationCounterparty.trim() }
          : {}),
        dueDate: new Date(`${obligationDueDate}T12:00:00`).toISOString(),
        accountId: obligationAccountId,
        categoryId: obligationCategoryId,
        ...(obligationDescription.trim()
          ? { description: obligationDescription.trim() }
          : {}),
      });

      setObligationTitle("");
      setObligationCounterparty("");
      setObligationAmount(null);
      setObligationDueDate(todayDate());
      setObligationAccountId("");
      setObligationCategoryId("");
      setObligationDescription("");
      setObligationModalOpen(false);

      await loadObligations();
    } catch (error) {
      setObligationError(
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível cadastrar o compromisso. Confira os dados e tente novamente.",
      );
    } finally {
      setObligationSaving(false);
    }
  }

  function closeObligationModal() {
    if (obligationSaving) return;

    setObligationModalOpen(false);
    setObligationError("");
  }

  const loading = transactionsLoading || obligationsLoading;

  return (
    <main className={styles.workspace}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <span className={styles.eyebrow}>DOMÍNIO</span>
          <h1>Doméstico</h1>
          <p>
            Organize as despesas, compromissos, compras parceladas e contas
            recorrentes da sua casa.
          </p>
        </div>

        <div className={styles.headerControls}>
          <div className={styles.actions}>
            <button
              type="button"
              className={`${styles.actionButton} ${styles.primaryAction}`}
              onClick={() => setExpenseModalOpen(true)}
            >
              + Nova despesa
            </button>
            <button
              type="button"
              className={`${styles.actionButton} ${styles.secondaryAction}`}
              onClick={() => {
                setObligationError("");
                setObligationTitle("");
                setObligationCounterparty("");
                setObligationAmount(null);
                setObligationDueDate(todayDate());
                setObligationAccountId("");
                setObligationCategoryId("");
                setObligationDescription("");
                setObligationModalOpen(true);
              }}
            >
              + Novo compromisso
            </button>
          </div>

          <label className={styles.monthPicker}>
            <span>Período das movimentações</span>
            <input
              type="month"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
            />
          </label>
        </div>
      </header>

      <section
        className={styles.metrics}
        aria-label="Resumo financeiro doméstico"
      >
        <article className={styles.metric}>
          <span>Despesas do período</span>
          <strong>
            {transactionsLoading ? "Carregando..." : currency.format(totalExpenses)}
          </strong>
          <small>{transactions.length} movimentações no período</small>
        </article>

        <article className={styles.metric}>
          <span>Compromissos em aberto</span>
          <strong>
            {obligationsLoading
              ? "Carregando..."
              : currency.format(amount(summary.totalRemainingAmount))}
          </strong>
          <small>
            {summary.pendingCount + summary.partiallySettledCount} pendências
          </small>
        </article>

        <article className={styles.metric}>
          <span>Contas recorrentes</span>
          <strong>{recurringLoading ? "..." : recurringBills.length}</strong>
          <small>Recorrências domésticas ativas</small>
        </article>
      </section>

      <section className={styles.columns}>
        <article className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2>Compromissos pendentes</h2>
              <p>Obrigações domésticas registradas no financeiro.</p>
            </div>
            <span className={styles.counter}>{obligations.length}</span>
          </div>

          {obligationsLoading ? (
            <p className={styles.empty}>Carregando compromissos...</p>
          ) : obligations.length === 0 ? (
            <p className={styles.empty}>
              Nenhum compromisso doméstico encontrado.
            </p>
          ) : (
            <ul className={styles.list}>
              {obligations.map((item) => (
                <li key={item.id}>
                  <div>
                    <strong>{item.title}</strong>
                    <small>Vencimento: {formatDate(item.dueDate)}</small>
                  </div>
                  <strong>{currency.format(amount(item.amount))}</strong>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2>Categorias domésticas</h2>
              <p>Classificações disponíveis para despesas da casa.</p>
            </div>
            <span className={styles.counter}>{categories.length}</span>
          </div>

          {categoriesLoading ? (
            <p className={styles.empty}>Carregando categorias...</p>
          ) : categories.length === 0 ? (
            <p className={styles.empty}>
              Nenhuma categoria doméstica encontrada.
            </p>
          ) : (
            <ul className={styles.categoryList}>
              {categories.map((category) => (
                <li key={category.id}>{category.name}</li>
              ))}
            </ul>
          )}
        </article>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <h2>Movimentações do período</h2>
            <p>
              Despesas vinculadas a categorias do domínio Doméstico.
            </p>
          </div>
          <span className={styles.counter}>{transactions.length}</span>
        </div>

        {transactionsLoading ? (
          <p className={styles.empty}>Carregando movimentações...</p>
        ) : transactions.length === 0 ? (
          <p className={styles.empty}>
            Nenhuma movimentação doméstica neste período.
          </p>
        ) : (
          <ul className={styles.list}>
            {transactions.map((transaction) => (
              <li key={transaction.id}>
                <div>
                  <strong>{transaction.title}</strong>
                  <small>{formatDate(transaction.date)}</small>
                </div>
                <strong className={styles.expense}>
                  − {currency.format(amount(transaction.amount))}
                </strong>
              </li>
            ))}
          </ul>
        )}
      </section>

      <CreateTransactionModal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        onCreated={() => {
          void loadTransactions();
          void loadObligations();
        }}
        initialType="EXPENSE"
        categoryDomain="DOMESTIC"
      />

      <Modal
        open={obligationModalOpen}
        onClose={closeObligationModal}
        title="Novo compromisso doméstico"
        closeOnOverlayClick={!obligationSaving}
      >
        <form className={styles.form} onSubmit={handleCreateObligation}>
          <section className={styles.formSection}>
            <div className={styles.sectionHeading}>
              <span>01</span>
              <div>
                <h3>Dados do compromisso</h3>
                <p>Identifique a despesa e quem receberá o pagamento.</p>
              </div>
            </div>

            <Field
              label="Descrição do compromisso"
              htmlFor="domestic-obligation-title"
              required
            >
              <Input
                id="domestic-obligation-title"
                value={obligationTitle}
                onChange={(event) => setObligationTitle(event.target.value)}
                placeholder="Ex.: Aluguel, mensalidade escolar ou condomínio"
                maxLength={160}
                required
                disabled={obligationSaving}
              />
            </Field>

            <Field
              label="Favorecido ou fornecedor"
              htmlFor="domestic-obligation-counterparty"
              helperText="Opcional. Informe a pessoa ou empresa que receberá o pagamento."
            >
              <Input
                id="domestic-obligation-counterparty"
                value={obligationCounterparty}
                onChange={(event) => setObligationCounterparty(event.target.value)}
                placeholder="Ex.: Imobiliária, escola ou companhia de energia"
                maxLength={160}
                disabled={obligationSaving}
              />
            </Field>
          </section>

          <section className={styles.formSection}>
            <div className={styles.sectionHeading}>
              <span>02</span>
              <div>
                <h3>Valores e vencimento</h3>
                <p>Informe o valor previsto e a data em que a despesa vence.</p>
              </div>
            </div>

            <div className={styles.formGrid}>
              <Field
                label="Valor previsto (R$)"
                htmlFor="domestic-obligation-amount"
                required
              >
                <CurrencyInput
                  id="domestic-obligation-amount"
                  name="amount"
                  value={obligationAmount}
                  onChange={setObligationAmount}
                  currency="BRL"
                  placeholder="R$ 0,00"
                  disabled={obligationSaving}
                  required
                />
              </Field>

              <Field
                label="Data de vencimento"
                htmlFor="domestic-obligation-due-date"
                required
              >
                <Input
                  id="domestic-obligation-due-date"
                  type="date"
                  value={obligationDueDate}
                  onChange={(event) => setObligationDueDate(event.target.value)}
                  required
                  disabled={obligationSaving}
                />
              </Field>
            </div>
          </section>

          <section className={styles.formSection}>
            <div className={styles.sectionHeading}>
              <span>03</span>
              <div>
                <h3>Classificação financeira</h3>
                <p>Escolha de qual conta sairá o pagamento e como classificá-lo.</p>
              </div>
            </div>

            <Field
              label="Conta financeira"
              htmlFor="domestic-obligation-account"
              required
            >
              <Select
                id="domestic-obligation-account"
                value={obligationAccountId}
                onChange={(event) => setObligationAccountId(event.target.value)}
                required
                disabled={obligationSaving}
              >
                <option value="">Selecione a conta</option>
                {activeAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </Select>
            </Field>

            {activeAccounts.length === 0 && (
              <p className={styles.fieldHint}>
                Nenhuma conta ativa disponível. Cadastre ou ative uma conta
                antes de criar o compromisso.
              </p>
            )}

            <Field
              label="Categoria doméstica"
              htmlFor="domestic-obligation-category"
              required
            >
              <Select
                id="domestic-obligation-category"
                value={obligationCategoryId}
                onChange={(event) => setObligationCategoryId(event.target.value)}
                required
                disabled={obligationSaving || categoriesLoading}
              >
                <option value="">Selecione a categoria</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
          </section>

          <section className={styles.formSection}>
            <div className={styles.sectionHeading}>
              <span>04</span>
              <div>
                <h3>Informações adicionais</h3>
                <p>Registre detalhes úteis para a consulta futura.</p>
              </div>
            </div>

            <Field
              label="Observações"
              htmlFor="domestic-obligation-description"
              helperText="Campo opcional."
            >
              <Textarea
                id="domestic-obligation-description"
                value={obligationDescription}
                onChange={(event) => setObligationDescription(event.target.value)}
                rows={3}
                maxLength={2000}
                placeholder="Referência, competência, número do documento ou outros detalhes."
                disabled={obligationSaving}
              />
            </Field>
          </section>

          <aside className={styles.preview} aria-live="polite">
            <div className={styles.previewHeader}>
              <div>
                <span>RESUMO</span>
                <h3>Confira o compromisso</h3>
              </div>
              <strong>{currency.format(obligationAmount ?? 0)}</strong>
            </div>

            <p className={styles.previewTitle}>
              {obligationTitle.trim() || "Descrição não preenchida"}
            </p>

            <div className={styles.previewDetails}>
              <span>
                <strong>Favorecido</strong>
                {obligationCounterparty.trim() || "Não informado"}
              </span>
              <span>
                <strong>Vencimento</strong>
                {obligationDueDate
                  ? formatDate(`${obligationDueDate}T12:00:00`)
                  : "Não informado"}
              </span>
              <span>
                <strong>Conta</strong>
                {activeAccounts.find(
                  (account) => account.id === obligationAccountId,
                )?.name ?? "Não selecionada"}
              </span>
              <span>
                <strong>Categoria</strong>
                {categories.find(
                  (category) => category.id === obligationCategoryId,
                )?.name ?? "Não selecionada"}
              </span>
            </div>
          </aside>

          {obligationError && (
            <p className={styles.formError} role="alert">
              {obligationError}
            </p>
          )}

          <div className={styles.formActions}>
            <Button
              type="button"
              variant="outline"
              onClick={closeObligationModal}
              disabled={obligationSaving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={obligationSaving}
              disabled={
                obligationSaving ||
                activeAccounts.length === 0 ||
                categories.length === 0
              }
            >
              Salvar compromisso
            </Button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
