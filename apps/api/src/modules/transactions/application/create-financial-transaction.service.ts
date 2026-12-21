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

/**
 * Dados necessários para registrar uma movimentação financeira já validada
 * pelo domínio de origem.
 */
export interface CreateFinancialTransactionInput {
  tenantId: string;
  userId: string;
  accountId: string;
  categoryId: string;
  subCategoryId?: string;
  title: string;
  amount: Prisma.Decimal;
  type: TransactionType;
  paymentMethod: FinancialPaymentMethod;
  date: Date;
  description?: string;
  ledgerDescription?: string;
}

/**
 * Centraliza a criação de transações, lançamentos contábeis e atualização
 * do saldo. Recebe a transação Prisma do chamador para que toda a operação
 * de negócio seja confirmada ou revertida em conjunto.
 *
 * As validações específicas de cada domínio (por exemplo, categoria
 * vinculada a Veículos) permanecem nos respectivos casos de uso.
 */
@Injectable()
export class CreateFinancialTransactionService {
  async execute(
    tx: Prisma.TransactionClient,
    input: CreateFinancialTransactionInput,
  ) {
    if (input.paymentMethod === FinancialPaymentMethod.CREDIT_CARD) {
      throw new BadRequestException(
        'Compras no cartão devem utilizar o fluxo de compras de cartão de crédito.',
      );
    }

    if (!input.amount.isFinite() || input.amount.lessThanOrEqualTo(0)) {
      throw new BadRequestException(
        'O valor da transação deve ser maior que zero.',
      );
    }

    const account = await tx.account.findFirst({
      where: {
        id: input.accountId,
        tenantId: input.tenantId,
        archivedAt: null,
        status: 'ACTIVE',
      },
    });

    if (!account) {
      throw new NotFoundException('Conta não encontrada.');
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
        'Você não possui acesso ativo a esta conta.',
      );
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

    const transaction = await tx.transaction.create({
      data: {
        tenantId: input.tenantId,
        userId: input.userId,
        accountId: account.id,
        categoryId: category.id,
        subCategoryId: input.subCategoryId,
        title: input.title.trim(),
        amount: input.amount,
        type: input.type,
        paymentMethod: input.paymentMethod,
        date: input.date,
        description: input.description?.trim() || null,
      },
    });

    await tx.ledgerEntry.create({
      data: {
        tenantId: input.tenantId,
        userId: input.userId,
        accountId: account.id,
        type:
          input.type === TransactionType.INCOME
            ? LedgerEntryType.CREDIT
            : LedgerEntryType.DEBIT,
        amount: input.amount,
        referenceId: transaction.id,
        referenceType: LedgerReferenceType.TRANSACTION,
        description:
          input.ledgerDescription?.trim() ||
          input.description?.trim() ||
          input.title.trim(),
      },
    });

    const balanceUpdate = await tx.account.updateMany({
      where: {
        id: account.id,
        tenantId: input.tenantId,
        archivedAt: null,
        status: 'ACTIVE',
      },
      data: {
        balance:
          input.type === TransactionType.INCOME
            ? { increment: input.amount }
            : { decrement: input.amount },
      },
    });

    if (balanceUpdate.count !== 1) {
      throw new NotFoundException(
        'A conta não está mais disponível para movimentação.',
      );
    }

    return transaction;
  }
}
