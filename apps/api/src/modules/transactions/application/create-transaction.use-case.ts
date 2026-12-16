import { BadRequestException, Injectable } from '@nestjs/common';
import {
  FinancialPaymentMethod,
  Prisma,
  TransactionType,
} from '@prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { CreateFinancialTransactionService } from './create-financial-transaction.service';
import { runSerializableTransaction } from './run-serializable-transaction';

/** Dados recebidos pela operação de criação de uma transação financeira. */
export interface CreateTransactionInput {
  tenantId: string;
  userId: string;
  accountId: string;
  categoryId: string;
  subCategoryId?: string;
  title: string;
  amount: string;
  type: TransactionType;
  paymentMethod: FinancialPaymentMethod;
  date: string;
  description?: string;
}

/**
 * Coordena a criação de uma transação solicitada diretamente pelo módulo
 * financeiro. A execução contábil é delegada ao serviço compartilhado.
 */
@Injectable()
export class CreateTransactionUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly financialTransaction: CreateFinancialTransactionService,
  ) {}

  /** Valida a entrada e executa a movimentação em uma transação serializável. */
  async execute(input: CreateTransactionInput) {
    if (!input.paymentMethod) {
      throw new BadRequestException('Selecione uma forma de pagamento.');
    }

    const amount = new Prisma.Decimal(input.amount);

    if (!amount.isFinite() || amount.lte(0)) {
      throw new BadRequestException('O valor deve ser maior que zero.');
    }

    if (input.paymentMethod === FinancialPaymentMethod.CREDIT_CARD) {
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
          date: new Date(input.date),
          description: input.description,
        }),
      'Conflito de concorrência ao registrar a transação. Tente novamente.',
    );
  }
}
