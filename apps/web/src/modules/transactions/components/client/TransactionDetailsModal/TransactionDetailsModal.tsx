"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";

import { Modal } from "@/components/ui/overlay/Modal";
import { Button } from "@/components/ui/forms/Button";
import { useTenantStore } from "@/modules/tenant/stores";
import { transactionsService } from "../../../services/transactions.service";
import type { TransactionDetails, Transfer } from "../../../types/transaction";
import type { FinancialOperationSelection } from "../../../types/financial-history";
import { creditCardsService } from "@/modules/credit-cards/services/credit-cards.service";
import type { CreditCardInvoice } from "@/modules/credit-cards/types/credit-card-invoice";

import styles from "./TransactionDetailsModal.module.scss";

interface TransactionDetailsModalProps {
  selection: FinancialOperationSelection | null;
  open: boolean;
  onClose: () => void;
}

type DetailsData = TransactionDetails | Transfer | CreditCardInvoice;

type DetailsRequestState = {
  requestKey: string;
  tenantId: string;
  status: "success" | "error";
  data?: DetailsData;
};

const MONEY = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: "Dinheiro",
  PIX: "PIX",
  BANK_SLIP: "Boleto",
  DEBIT_CARD: "Cartão de débito",
};

function formatDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("pt-BR").format(date);
}

function formatPaymentMethod(value?: string | null) {
  if (!value) return "Não informada";
  return PAYMENT_METHOD_LABELS[value] ?? value.replace(/_/g, " ");
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className={styles.detailRow}>
      <dt>{label}</dt>
      <dd>{value || "—"}</dd>
    </div>
  );
}

export function TransactionDetailsModal({
  selection,
  open,
  onClose,
}: TransactionDetailsModalProps) {
  const activeTenantId = useTenantStore((state) => state.activeTenantId);
  const requestKey = selection ? JSON.stringify(selection) : "";

  const [requestState, setRequestState] =
    useState<DetailsRequestState | null>(null);

  const currentRequest =
    requestState?.requestKey === requestKey &&
    requestState?.tenantId === activeTenantId
      ? requestState
      : null;

  const transaction =
    selection?.operationType === "TRANSACTION" &&
    currentRequest?.status === "success"
      ? currentRequest.data as TransactionDetails
      : null;

  const transfer =
    selection?.operationType === "TRANSFER" &&
    currentRequest?.status === "success"
      ? currentRequest.data as Transfer
      : null;

  const invoice =
    selection?.operationType === "CREDIT_CARD_INVOICE_PAYMENT" &&
    currentRequest?.status === "success"
      ? currentRequest.data as CreditCardInvoice
      : null;

  const loading = open && Boolean(selection) && currentRequest === null;
  const error = currentRequest?.status === "error";

  const closeModal = useCallback(() => {
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open || !selection || !activeTenantId) return;

    let active = true;
    const requestedTenantId = activeTenantId;
    const requestedKey = requestKey;

    const request =
      selection.operationType === "TRANSACTION"
        ? transactionsService.get(selection.id)
        : selection.operationType === "TRANSFER"
          ? transactionsService.getTransfer(selection.id)
          : creditCardsService.getInvoice(selection.invoiceId);

    request
      .then((result) => {
        if (
          active &&
          useTenantStore.getState().activeTenantId === requestedTenantId
        ) {
          setRequestState({
            requestKey: requestedKey,
            tenantId: requestedTenantId,
            status: "success",
            data: result,
          });
        }
      })
      .catch(() => {
        if (
          active &&
          useTenantStore.getState().activeTenantId === requestedTenantId
        ) {
          setRequestState({
            requestKey: requestedKey,
            tenantId: requestedTenantId,
            status: "error",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [open, selection, requestKey, activeTenantId]);

  return (
    <Modal
      open={open}
      onClose={closeModal}
      title="Detalhes da movimentação"
      className={styles.modal}
    >
      {loading ? (
        <div className={styles.stateMessage} role="status">
          Carregando os detalhes da movimentação...
        </div>
      ) : error ? (
        <div className={styles.stateMessage} role="alert">
          <strong>Não foi possível carregar os detalhes.</strong>
          <span>
            Verifique seu acesso à conta e tente abrir a movimentação novamente.
          </span>
          <Button type="button" variant="secondary" onClick={closeModal}>
            Fechar
          </Button>
        </div>
      ) : transaction ? (
        <div className={styles.content}>
          <section
            className={`${styles.amountCard} ${
              transaction.type === "INCOME"
                ? styles.incomeAmountCard
                : styles.expenseAmountCard
            }`}
          >
            <div className={styles.amountHeader}>
              <span className={styles.typeBadge}>
                {transaction.type === "INCOME" ? "Receita" : "Despesa"}
              </span>
              <span className={styles.dateBadge}>
                {formatDate(transaction.date)}
              </span>
            </div>

            <span className={styles.amountCaption}>
              Valor total da movimentação
            </span>
            <strong className={styles.amountValue}>
              {MONEY.format(Number(transaction.amount))}
            </strong>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <h3>Resumo da movimentação</h3>
              <span className={styles.sectionHint}>INFORMAÇÕES PRINCIPAIS</span>
            </div>

            <dl className={styles.detailsGrid}>
              <DetailRow label="Descrição" value={transaction.title} />
              <DetailRow label="Conta utilizada" value={transaction.account?.name} />
              <DetailRow label="Categoria" value={transaction.category?.name} />
              <DetailRow label="Subcategoria" value={transaction.subCategory?.name} />
              <DetailRow label="Forma de pagamento" value={formatPaymentMethod(transaction.paymentMethod)} />
              <DetailRow label="Registrada em" value={formatDate(transaction.createdAt)} />
            </dl>
            {transaction.description && (
              <div className={styles.description}>
                <span>Observações</span>
                <p>{transaction.description}</p>
              </div>
            )}
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <h3>Composição do pagamento</h3>
              <span className={styles.sectionHint}>
                {(transaction.payments ?? []).length > 1
                  ? `${transaction.payments!.length} pagamentos`
                  : "PAGAMENTO"}
              </span>
            </div>

            {transaction.payments && transaction.payments.length > 0 ? (
              <div className={styles.paymentList}>
                {transaction.payments.map((payment) => (
                  <div className={styles.paymentItem} key={payment.id}>
                    <div>
                      <strong>{payment.account.name}</strong>
                      <span>{formatPaymentMethod(payment.paymentMethod)}</span>
                    </div>
                    <strong className={styles.paymentAmount}>
                      {MONEY.format(Number(payment.amount))}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.paymentItem}>
                <div>
                  <strong>{transaction.account?.name ?? "Conta principal"}</strong>
                  <span>{formatPaymentMethod(transaction.paymentMethod)}</span>
                </div>
                <strong className={styles.paymentAmount}>
                  {MONEY.format(Number(transaction.amount))}
                </strong>
              </div>
            )}
          </section>

          {transaction.installments && transaction.installments.length > 0 && (
            <section className={styles.section}>
              <h3>Parcelamento</h3>
              <div className={styles.paymentList}>
                {transaction.installments.map((installment) => (
                  <div className={styles.paymentItem} key={installment.id}>
                    <div>
                      <strong>Parcela {installment.installmentNumber}</strong>
                      <span>
                        Vencimento: {formatDate(installment.dueDate)} · {installment.status}
                      </span>
                      {installment.paidAt && (
                        <span>Pagamento: {formatDate(installment.paidAt)}</span>
                      )}
                    </div>
                    <strong className={styles.paymentAmount}>
                      {MONEY.format(Number(installment.amount))}
                    </strong>
                  </div>
                ))}
              </div>
            </section>
          )}

          {transaction.recurringBillOccurrences &&
            transaction.recurringBillOccurrences.length > 0 && (
              <section className={styles.section}>
                <h3>Recorrência</h3>
                <div className={styles.paymentList}>
                  {transaction.recurringBillOccurrences.map((occurrence) => (
                    <div className={styles.paymentItem} key={occurrence.id}>
                      <div>
                        <strong>{occurrence.status}</strong>
                        <span>Vencimento: {formatDate(occurrence.dueDate)}</span>
                        {occurrence.paidAt && (
                          <span>Pagamento: {formatDate(occurrence.paidAt)}</span>
                        )}
                      </div>
                      <strong className={styles.paymentAmount}>
                        {MONEY.format(
                          Number(occurrence.paidAmount ?? occurrence.expectedAmount ?? 0),
                        )}
                      </strong>
                    </div>
                  ))}
                </div>
              </section>
            )}

          {transaction.financialObligation && (
            <section className={styles.section}>
              <h3>Obrigação financeira relacionada</h3>
              <dl className={styles.detailsGrid}>
                <DetailRow label="Título" value={transaction.financialObligation.title} />
                <DetailRow label="Tipo" value={transaction.financialObligation.type} />
                <DetailRow label="Situação" value={transaction.financialObligation.status} />
                <DetailRow label="Contraparte" value={transaction.financialObligation.counterparty} />
                <DetailRow label="Vencimento" value={formatDate(transaction.financialObligation.dueDate)} />
                <DetailRow label="Liquidação" value={formatDate(transaction.financialObligation.settledAt)} />
              </dl>
            </section>
          )}

          {transaction.vehicleOperation && (
            <section className={styles.section}>
              <h3>Operação de veículo relacionada</h3>
              <dl className={styles.detailsGrid}>
                <DetailRow label="Operação" value={transaction.vehicleOperation.title} />
                <DetailRow label="Tipo" value={transaction.vehicleOperation.type} />
                <DetailRow label="Situação" value={transaction.vehicleOperation.status} />
                <DetailRow label="Situação financeira" value={transaction.vehicleOperation.financialStatus} />
                <DetailRow label="Data" value={formatDate(transaction.vehicleOperation.date)} />
                <DetailRow label="Odômetro" value={transaction.vehicleOperation.odometer != null ? `${transaction.vehicleOperation.odometer} km` : "—"} />
                <DetailRow label="Posto" value={transaction.vehicleOperation.station} />
                <DetailRow label="Oficina" value={transaction.vehicleOperation.workshop} />
              </dl>
            </section>
          )}

          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={closeModal}>
              Fechar
            </Button>
          </div>
        </div>
      ) : transfer ? (
        <div className={styles.content}>
          <section className={styles.amountCard}>
            <div className={styles.amountHeader}>
              <span className={styles.typeBadge}>Transferência</span>
              <span className={styles.dateBadge}>
                {formatDate(transfer.createdAt)}
              </span>
            </div>
            <span className={styles.amountCaption}>Valor transferido</span>
            <strong className={styles.amountValue}>
              {MONEY.format(Number(transfer.amount))}
            </strong>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <h3>Resumo da transferência</h3>
              <span className={styles.sectionHint}>ORIGEM E DESTINO</span>
            </div>
            <dl className={styles.detailsGrid}>
              <DetailRow label="Conta de origem" value={transfer.fromAccount.name} />
              <DetailRow label="Conta de destino" value={transfer.toAccount.name} />
              <DetailRow label="Registrada em" value={formatDate(transfer.createdAt)} />
            </dl>
            {transfer.description && (
              <div className={styles.description}>
                <span>Descrição</span>
                <p>{transfer.description}</p>
              </div>
            )}
          </section>

          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={closeModal}>
              Fechar
            </Button>
          </div>
        </div>
      ) : invoice && selection?.operationType === "CREDIT_CARD_INVOICE_PAYMENT" ? (
        <div className={styles.content}>
          <section className={styles.amountCard}>
            <div className={styles.amountHeader}>
              <span className={styles.typeBadge}>Pagamento de fatura</span>
              <span className={styles.dateBadge}>
                {formatDate(selection.date)}
              </span>
            </div>
            <span className={styles.amountCaption}>
              Valor desta liquidação
            </span>
            <strong className={styles.amountValue}>
              {MONEY.format(Number(selection.amount))}
            </strong>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <h3>Dados da fatura</h3>
              <span className={styles.sectionHint}>CARTÃO DE CRÉDITO</span>
            </div>
            <dl className={styles.detailsGrid}>
              <DetailRow
                label="Cartão"
                value={`${invoice.creditCard.name} · ${invoice.creditCard.brand}${invoice.creditCard.lastFourDigits ? ` •••• ${invoice.creditCard.lastFourDigits}` : ""}`}
              />
              <DetailRow label="Competência" value={invoice.referenceMonth} />
              <DetailRow label="Vencimento" value={formatDate(invoice.dueDate)} />
              <DetailRow
                label="Total da fatura"
                value={MONEY.format(Number(invoice.indicators.totalAmount))}
              />
              <DetailRow
                label="Total já pago"
                value={MONEY.format(Number(invoice.indicators.paidAmount))}
              />
              <DetailRow label="Situação" value={invoice.status} />
            </dl>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <h3>Liquidação selecionada</h3>
              <span className={styles.sectionHint}>PAGAMENTO NO HISTÓRICO</span>
            </div>
            <dl className={styles.detailsGrid}>
              <DetailRow
                label="Valor pago nesta operação"
                value={MONEY.format(Number(selection.amount))}
              />
              <DetailRow label="Data do pagamento" value={formatDate(selection.date)} />
              <DetailRow label="Conta utilizada" value={selection.accountName} />
            </dl>
          </section>

          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={closeModal}>
              Fechar
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.stateMessage}>
          Não há detalhes disponíveis para esta movimentação.
        </div>
      )}
    </Modal>
  );
}
