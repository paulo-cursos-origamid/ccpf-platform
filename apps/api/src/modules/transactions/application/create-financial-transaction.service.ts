import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  FinancialPaymentMethod,
  LedgerEntryType,
  LedgerReferenceType,
  Prisma,
  TransactionType,
} from '@prisma/client';

/** Uma parcela financeira da transação, vinculada à conta que efetivamente movimentará o saldo. */
export interface CreateFinancialTransactionPaymentInput {
  accountId: string;
  paymentMethod: FinancialPaymentMethod;
  amount: Prisma.Decimal;
}

/**
 * Dados necessários para registrar uma movimentação financeira.
 * payments é opcional para preservar os fluxos existentes de outros módulos.
 */
export interface CreateFinancialTransactionInput {
  tenantId: string;
  userId: string;
  accountId?: string;
  categoryId: string;
  subCategoryId?: string;
  title: string;
  amount: Prisma.Decimal;
  type: TransactionType;
  paymentMethod?: FinancialPaymentMethod;
  payments?: CreateFinancialTransactionPaymentInput[];
  date: Date;
  description?: string;
  ledgerDescription?: string;
}

/**
 * Centraliza a criação da transação e seus efeitos contábeis.
 * Mesmo quando há vários pagamentos, existe uma única transação de negócio;
 * os pagamentos detalham a distribuição e os lançamentos movimentam cada conta.
 */
@Injectable()
export class CreateFinancialTransactionService {
  async execute(
    tx: Prisma.TransactionClient,
    input: CreateFinancialTransactionInput,
  ) {
    if (!input.amount.isFinite() || input.amount.lessThanOrEqualTo(0)) {
      throw new BadRequestException(
        'O valor da transação deve ser maior que zero.',
      );
    }

    const isSplit = input.payments !== undefined;

    if (isSplit && input.type !== TransactionType.EXPENSE) {
      throw new BadRequestException(
        'O pagamento dividido está disponível somente para despesas.',
      );
    }

    if (isSplit && input.payments!.length < 2) {
      throw new BadRequestException(
        'Informe pelo menos duas formas de pagamento.',
      );
    }

    const payments: CreateFinancialTransactionPaymentInput[] = isSplit
      ? input.payments!
      : input.accountId && input.paymentMethod
        ? [
            {
              accountId: input.accountId,
              paymentMethod: input.paymentMethod,
              amount: input.amount,
            },
          ]
        : [];

    if (payments.length === 0) {
      throw new BadRequestException(
        'Selecione uma conta e uma forma de pagamento.',
      );
    }

    const paymentTotal = payments.reduce((total, payment) => {
      if (!payment.amount.isFinite() || payment.amount.lessThanOrEqualTo(0)) {
        throw new BadRequestException(
          'Cada pagamento deve possuir um valor maior que zero.',
        );
      }

      if (!payment.accountId || !payment.paymentMethod) {
        throw new BadRequestException(
          'Informe a conta e a forma de pagamento de cada parcela.',
        );
      }

      if (payment.paymentMethod === FinancialPaymentMethod.CREDIT_CARD) {
        throw new BadRequestException(
          'Compras no cartão devem utilizar o fluxo de compras de cartão de crédito.',
        );
      }

      return total.plus(payment.amount);
    }, new Prisma.Decimal(0));

    if (!paymentTotal.equals(input.amount)) {
      throw new BadRequestException(
        'A soma dos pagamentos deve ser exatamente igual ao valor da transação.',
      );
    }

    // Cada conta é validada uma única vez, mesmo que receba mais de um pagamento.
    const accountIds = [
      ...new Set(payments.map((payment) => payment.accountId)),
    ];
    const accounts = new Map<string, { id: string }>();

    for (const accountId of accountIds) {
      const account = await tx.account.findFirst({
        where: {
          id: accountId,
          tenantId: input.tenantId,
          archivedAt: null,
          status: 'ACTIVE',
        },
        select: { id: true },
      });

      if (!account) {
        throw new NotFoundException(
          'Uma das contas selecionadas não foi encontrada ou está inativa.',
        );
      }

      const membership = await tx.accountMember.findFirst({
        where: {
          accountId: account.id,
          userId: input.userId,
          status: 'ACTIVE',
        },
      });

      if (!membership) {
        throw new ForbiddenException(
          'Você não possui acesso ativo a uma das contas selecionadas.',
        );
      }

      accounts.set(account.id, account);
    }

    const category = await tx.category.findFirst({
      where: {
        id: input.categoryId,
        tenantId: input.tenantId,
        deletedAt: null,
      },
    });

    if (!category) {
      throw new NotFoundException('Categoria não encontrada.');
    }

    if (category.type !== input.type) {
      throw new BadRequestException(
        'A categoria não corresponde ao tipo da transação.',
      );
    }

    if (input.subCategoryId) {
      const subCategory = await tx.subCategory.findFirst({
        where: {
          id: input.subCategoryId,
          categoryId: category.id,
          deletedAt: null,
        },
      });

      if (!subCategory) {
        throw new NotFoundException(
          'Subcategoria não encontrada para a categoria informada.',
        );
      }
    }

    // Os campos principais permanecem preenchidos para compatibilidade com consultas antigas.
    const primaryPayment = payments[0];
    const transaction = await tx.transaction.create({
      data: {
        tenantId: input.tenantId,
        userId: input.userId,
        accountId: primaryPayment.accountId,
        categoryId: category.id,
        subCategoryId: input.subCategoryId,
        title: input.title.trim(),
        amount: input.amount,
        type: input.type,
        paymentMethod: primaryPayment.paymentMethod,
        date: input.date,
        description: input.description?.trim() || null,
      },
    });

    if (isSplit) {
      await tx.transactionPayment.createMany({
        data: payments.map((payment) => ({
          tenantId: input.tenantId,
          transactionId: transaction.id,
          accountId: payment.accountId,
          paymentMethod: payment.paymentMethod,
          amount: payment.amount,
        })),
      });
    }

    // Agrupa valores por conta para produzir somente um lançamento contábil
    // por conta e evitar duplicidade na chave única do LedgerEntry.
    const totalsByAccount = new Map<string, Prisma.Decimal>();

    for (const payment of payments) {
      const current =
        totalsByAccount.get(payment.accountId) ?? new Prisma.Decimal(0);

      totalsByAccount.set(payment.accountId, current.plus(payment.amount));
    }

    const ledgerType =
      input.type === TransactionType.INCOME
        ? LedgerEntryType.CREDIT
        : LedgerEntryType.DEBIT;

    const ledgerDescription =
      input.ledgerDescription?.trim() ||
      input.description?.trim() ||
      input.title.trim();

    for (const [accountId, accountAmount] of totalsByAccount) {
      await tx.ledgerEntry.create({
        data: {
          tenantId: input.tenantId,
          userId: input.userId,
          accountId,
          type: ledgerType,
          amount: accountAmount,
          referenceId: transaction.id,
          referenceType: LedgerReferenceType.TRANSACTION,
          effectiveAt: transaction.date,
          description: ledgerDescription,
        },
      });

      const balanceUpdate = await tx.account.updateMany({
        where: {
          id: accountId,
          tenantId: input.tenantId,
          archivedAt: null,
          status: 'ACTIVE',
        },
        data: {
          balance:
            input.type === TransactionType.INCOME
              ? { increment: accountAmount }
              : { decrement: accountAmount },
        },
      });

      if (balanceUpdate.count !== 1) {
        throw new NotFoundException(
          'Uma das contas não está mais disponível para movimentação.',
        );
      }
    }

    return transaction;
  }
}
