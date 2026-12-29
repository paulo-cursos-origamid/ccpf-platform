import { BadRequestException, Injectable } from '@nestjs/common';
import {
  FinancialPaymentMethod,
  Prisma,
  TransactionType,
} from '@prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { CreateFinancialTransactionService } from './create-financial-transaction.service';
import { runSerializableTransaction } from './run-serializable-transaction';

/** Uma forma de pagamento e a conta responsável por movimentar seu valor. */
export interface CreateTransactionPaymentInput {
  accountId: string;
  paymentMethod: FinancialPaymentMethod;
  amount: string;
}

/** Dados recebidos pela operação de criação de uma transação financeira. */
export interface CreateTransactionInput {
  tenantId: string;
  userId: string;
  accountId?: string;
  categoryId: string;
  subCategoryId?: string;
  title: string;
  amount: string;
  type: TransactionType;
  paymentMethod?: FinancialPaymentMethod;
  payments?: CreateTransactionPaymentInput[];
  date: string;
  description?: string;
}

/**
 * Coordena a criação de uma transação solicitada pelo módulo financeiro.
 * Converte valores recebidos e delega a execução contábil ao serviço compartilhado.
 */
@Injectable()
export class CreateTransactionUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly financialTransaction: CreateFinancialTransactionService,
  ) {}

  /** Valida a entrada e executa a movimentação em uma transação serializável. */
  async execute(input: CreateTransactionInput) {
    const amount = new Prisma.Decimal(input.amount);

    if (!amount.isFinite() || amount.lte(0)) {
      throw new BadRequestException('O valor deve ser maior que zero.');
    }

    if (!input.payments && (!input.paymentMethod || !input.accountId)) {
      throw new BadRequestException(
        'Selecione uma conta e uma forma de pagamento.',
      );
    }

    if (
      input.paymentMethod === FinancialPaymentMethod.CREDIT_CARD ||
      input.payments?.some(
        (payment) =>
          payment.paymentMethod === FinancialPaymentMethod.CREDIT_CARD,
      )
    ) {
      throw new BadRequestException(
        'Compras com cartão de crédito devem ser registradas no módulo de cartões.',
      );
    }

    return runSerializableTransaction(
      this.prisma,
      (tx) =>
        this.financialTransaction.execute(tx, {
          tenantId: input.tenantId,
          userId: input.userId,
          accountId: input.accountId,
          categoryId: input.categoryId,
          subCategoryId: input.subCategoryId,
          title: input.title,
          amount,
          type: input.type,
          paymentMethod: input.paymentMethod,
          payments: input.payments?.map((payment) => ({
            accountId: payment.accountId,
            paymentMethod: payment.paymentMethod,
            amount: new Prisma.Decimal(payment.amount),
          })),
          date: new Date(input.date),
          description: input.description,
        }),
      'Conflito de concorrência ao registrar a transação. Tente novamente.',
    );
  }
}
