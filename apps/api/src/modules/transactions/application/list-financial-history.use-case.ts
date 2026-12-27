import { Injectable } from '@nestjs/common';
import { LedgerEntryType, LedgerReferenceType, Prisma } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

/**
 * Retorna o histórico financeiro sem duplicar a transação de negócio.
 * Os pagamentos detalhados representam a distribuição real entre contas.
 */
@Injectable()
export class ListFinancialHistoryUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(tenantId: string, userId: string) {
    const [transactions, transfers] = await Promise.all([
      this.prisma.transaction.findMany({
        where: {
          tenantId,
          account: {
            accountMembers: {
              some: { userId, status: 'ACTIVE' },
            },
          },
          // Evita apresentar detalhes de contas às quais o usuário perdeu acesso.
          payments: {
            every: {
              account: {
                accountMembers: {
                  some: { userId, status: 'ACTIVE' },
                },
              },
            },
          },
        },
        include: {
          account: { select: { id: true, name: true } },
          category: { select: { id: true, name: true } },
          payments: {
            include: {
              account: { select: { id: true, name: true } },
            },
          },
        },
      }),
      this.prisma.transfer.findMany({
        where: {
          tenantId,
          fromAccount: {
            accountMembers: {
              some: { userId, status: 'ACTIVE' },
            },
          },
          toAccount: {
            accountMembers: {
              some: { userId, status: 'ACTIVE' },
            },
          },
        },
        include: {
          fromAccount: { select: { id: true, name: true } },
          toAccount: { select: { id: true, name: true } },
        },
      }),
    ]);

    const transactionIds = transactions.map((item) => item.id);
    const transferIds = transfers.map((item) => item.id);

    const invoiceSettlements =
      await this.prisma.financialObligationSettlement.findMany({
        where: {
          tenantId,
          settledAmount: { gt: 0 },
          obligation: {
            type: 'PAYABLE',
            sourceType: 'CREDIT_CARD_INVOICE',
          },
          account: {
            accountMembers: {
              some: { userId, status: 'ACTIVE' },
            },
          },
        },
        include: {
          account: { select: { id: true, name: true } },
          obligation: { select: { title: true, sourceId: true } },
        },
      });

    const invoiceSettlementIds = invoiceSettlements.map((item) => item.id);

    const [installments, recurringOccurrences] = await Promise.all([
      this.prisma.installment.findMany({
        where: {
          tenantId,
          transactionId: { in: transactionIds },
        },
        select: {
          transactionId: true,
          installmentNumber: true,
          plan: {
            select: {
              title: true,
              installmentCount: true,
            },
          },
        },
      }),
      this.prisma.recurringBillOccurrence.findMany({
        where: {
          tenantId,
          transactionId: { in: transactionIds },
        },
        select: {
          transactionId: true,
          recurringBill: {
            select: { title: true },
          },
        },
      }),
    ]);

    const installmentByTransaction = new Map(
      installments.map((item) => [item.transactionId, item]),
    );

    const recurringByTransaction = new Map(
      recurringOccurrences.map((item) => [item.transactionId, item]),
    );

    const ledgerEntries = await this.prisma.ledgerEntry.findMany({
      where: {
        tenantId,
        OR: [
          {
            referenceType: LedgerReferenceType.TRANSACTION,
            referenceId: { in: transactionIds },
          },
          {
            referenceType: LedgerReferenceType.TRANSFER,
            referenceId: { in: transferIds },
          },
          {
            referenceType: LedgerReferenceType.CREDIT_CARD_INVOICE_PAYMENT,
            referenceId: { in: invoiceSettlementIds },
          },
        ],
      },
      select: {
        referenceId: true,
        referenceType: true,
        reversedAt: true,
        type: true,
        amount: true,
      },
    });

    const groupLedgerEntries = (referenceType: LedgerReferenceType) => {
      const grouped = new Map<string, typeof ledgerEntries>();

      for (const entry of ledgerEntries) {
        if (entry.referenceType !== referenceType) continue;

        const entries = grouped.get(entry.referenceId) ?? [];
        entries.push(entry);
        grouped.set(entry.referenceId, entries);
      }

      return grouped;
    };

    const invoiceSettlementLedger = groupLedgerEntries(
      LedgerReferenceType.CREDIT_CARD_INVOICE_PAYMENT,
    );
    const transactionLedger = groupLedgerEntries(
      LedgerReferenceType.TRANSACTION,
    );
    const transferLedger = groupLedgerEntries(LedgerReferenceType.TRANSFER);

    const transactionItems = transactions.flatMap((item) => {
      const originals = transactionLedger.get(item.id) ?? [];
      const expectedType =
        item.type === 'INCOME'
          ? LedgerEntryType.CREDIT
          : LedgerEntryType.DEBIT;

      // A operação só é considerada estornada quando todos os lançamentos
      // existem, correspondem ao valor original e foram revertidos.
      const originalTotal = originals.reduce(
        (total, entry) => total.plus(entry.amount.toString()),
        new Prisma.Decimal(0),
      );

      const ledgerConsistent =
        originals.length > 0 &&
        originals.every((entry) => entry.type === expectedType) &&
        originalTotal.equals(new Prisma.Decimal(item.amount.toString()));

      const reversed =
        ledgerConsistent &&
        originals.every((entry) => entry.reversedAt !== null);

      const installment = installmentByTransaction.get(item.id);
      const recurring = recurringByTransaction.get(item.id);

      const origin = installment
        ? 'INSTALLMENT' as const
        : recurring
          ? 'RECURRING_BILL' as const
          : 'MANUAL' as const;

      const originDescription = installment
        ? `Parcela ${installment.installmentNumber}/${installment.plan.installmentCount} · ${installment.plan.title}`
        : recurring
          ? `Conta recorrente · ${recurring.recurringBill.title}`
          : null;

      // Registros excluídos só permanecem visíveis quando o estorno integral
      // está comprovado pelos lançamentos originais.
      if (item.deletedAt && !reversed) return [];

      const transactionPayments = item.payments ?? [];
      const payments = transactionPayments.length > 0
        ? transactionPayments.map((payment) => ({
            accountId: payment.account.id,
            accountName: payment.account.name,
            paymentMethod: payment.paymentMethod,
            amount: payment.amount.toString(),
          }))
        : [{
            accountId: item.account.id,
            accountName: item.account.name,
            paymentMethod: item.paymentMethod ?? null,
            amount: item.amount.toString(),
          }];

      return [{
        id: item.id,
        operationType: 'TRANSACTION' as const,
        origin,
        originDescription,
        title: item.title,
        description: item.description,
        date: item.date,
        amount: item.amount.toString(),
        direction: item.type,
        accountId: item.account.id,
        accountName: item.account.name,
        categoryName: item.category.name,
        payments,
        fromAccountId: null,
        fromAccountName: null,
        toAccountId: null,
        toAccountName: null,
        status: reversed ? 'REVERSED' as const : 'COMPLETED' as const,
      }];
    });

    const transferItems = transfers.flatMap((item) => {
      const originals = transferLedger.get(item.id) ?? [];
      const reversed =
        originals.length === 2 &&
        originals.every((entry) => entry.reversedAt !== null);

      if (item.deletedAt && !reversed) return [];

      return [{
        id: item.id,
        operationType: 'TRANSFER' as const,
        origin: 'TRANSFER' as const,
        originDescription: null,
        title: item.description || 'Transferência entre contas',
        description: item.description,
        date: item.createdAt,
        amount: item.amount.toString(),
        direction: 'TRANSFER' as const,
        accountId: null,
        accountName: null,
        categoryName: null,
        payments: [],
        fromAccountId: item.fromAccount.id,
        fromAccountName: item.fromAccount.name,
        toAccountId: item.toAccount.id,
        toAccountName: item.toAccount.name,
        status: reversed ? 'REVERSED' as const : 'COMPLETED' as const,
      }];
    });

    const invoiceSettlementItems = invoiceSettlements.map((item) => {
      const originals = invoiceSettlementLedger.get(item.id) ?? [];
      const reversed =
        originals.length > 0 &&
        originals.every((entry) => entry.reversedAt !== null);

      return {
        id: item.id,
        invoiceId: item.obligation.sourceId,
        operationType: 'CREDIT_CARD_INVOICE_PAYMENT' as const,
        origin: 'CREDIT_CARD_INVOICE' as const,
        originDescription: 'Pagamento de fatura de cartão de crédito',
        title: item.obligation.title,
        description: 'Pagamento de fatura de cartão de crédito',
        date: item.settledAt,
        amount: item.settledAmount.toString(),
        direction: 'EXPENSE' as const,
        accountId: item.account.id,
        accountName: item.account.name,
        categoryName: null,
        // A liquidação usa uma única conta e um único meio de pagamento.
        // Expor esses dados como parcela mantém o filtro uniforme no frontend.
        payments: [
          {
            accountId: item.account.id,
            accountName: item.account.name,
            paymentMethod: item.paymentMethod,
            amount: item.settledAmount.toString(),
          },
        ],
        fromAccountId: null,
        fromAccountName: null,
        toAccountId: null,
        toAccountName: null,
        status: reversed ? 'REVERSED' as const : 'COMPLETED' as const,
      };
    });

    return [
      ...transactionItems,
      ...transferItems,
      ...invoiceSettlementItems,
    ].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }
}
