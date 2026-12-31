import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CategoryType,
  FinancialObligationStatus as PrismaFinancialObligationStatus,
  FinancialObligationSourceType as PrismaFinancialObligationSourceType,
  FinancialObligationType as PrismaFinancialObligationType,
  FinancialPaymentMethod as PrismaFinancialPaymentMethod,
  LedgerEntryType,
  LedgerReferenceType,
  Prisma,
  TransactionType,
} from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { FinancialObligationEntity } from '../../domain/entities/financial-obligation.entity';
import { FinancialObligationSettlementEntity } from '../../domain/entities/financial-obligation-settlement.entity';
import {
  FinancialObligationFilters,
  FinancialObligationRepository,
  SettleFinancialObligationOptions,
} from '../../domain/repositories/financial-obligation.repository';
import { FinancialObligationStatus } from '../../domain/enums/financial-obligation-status.enum';
import { FinancialObligationType } from '../../domain/enums/financial-obligation-type.enum';
import { FinancialObligationSourceType } from '../../domain/enums/financial-obligation-source-type.enum';
import { FinancialPaymentMethod } from '../../domain/enums/financial-payment-method.enum';

/** Implementa o acesso persistente relacionado a Prisma Financial Obligation, encapsulando consultas e comandos. */
@Injectable()
export class PrismaFinancialObligationRepository implements FinancialObligationRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Cria a ocorrência a partir dos dados fornecidos e devolve a entidade resultante. */
  async create(
    obligation: FinancialObligationEntity,
  ): Promise<FinancialObligationEntity> {
    if (obligation.sourceType !== FinancialObligationSourceType.MANUAL) {
      throw new BadRequestException(
        'Compromissos com origem automática devem usar createOrFindBySource.',
      );
    }

    const created = await this.prisma.financialObligation.create({
      data: this.toCreateData(obligation),
    });

    return this.toDomain(created);
  }

  /** Cria or Find By Source após validar os dados recebidos. */
  async createOrFindBySource(
    obligation: FinancialObligationEntity,
  ): Promise<FinancialObligationEntity> {
    const sourceId = obligation.sourceId;

    if (
      obligation.sourceType === FinancialObligationSourceType.MANUAL ||
      !sourceId
    ) {
      throw new BadRequestException(
        'A criação idempotente exige uma origem automática identificada.',
      );
    }

    const where = {
      tenantId: obligation.tenantId,
      sourceType: obligation.sourceType as PrismaFinancialObligationSourceType,
      sourceId,
    };

    const existing = await this.prisma.financialObligation.findFirst({
      where,
      include: { settlements: true },
    });

    if (existing) {
      return this.toDomain(existing);
    }

    try {
      const created = await this.prisma.financialObligation.create({
        data: this.toCreateData(obligation),
        include: { settlements: true },
      });

      return this.toDomain(created);
    } catch (error) {
      if (!this.isSourceUniqueConflict(error)) {
        throw error;
      }

      // Outra requisição pode ter criado a mesma origem simultaneamente.
      const concurrent = await this.prisma.financialObligation.findFirst({
        where,
        include: { settlements: true },
      });

      if (concurrent) {
        return this.toDomain(concurrent);
      }

      throw error;
    }
  }

  /** Executa a operação find By Id sobre o contexto informado. */
  async findById(
    id: string,
    tenantId: string,
    userId: string,
  ): Promise<FinancialObligationEntity | null> {
    const obligation = await this.prisma.financialObligation.findFirst({
      where: {
        id,
        tenantId,
        OR: [
          {
            account: {
              accountMembers: {
                some: { userId, status: 'ACTIVE' },
              },
            },
          },
          {
            sourceType: {
              in: [
                PrismaFinancialObligationSourceType.CREDIT_CARD_INVOICE,
                PrismaFinancialObligationSourceType.RECURRING_BILL_OCCURRENCE,
                PrismaFinancialObligationSourceType.INSTALLMENT,
                PrismaFinancialObligationSourceType.VEHICLE_OPERATION,
              ],
            },
            tenant: {
              members: {
                some: { userId, status: 'ACTIVE' },
              },
            },
          },
        ],
      },
      include: { settlements: true },
    });

    return obligation ? this.toDomain(obligation) : null;
  }
  /** Executa a operação find By Source sobre o contexto informado. */
  async findBySource(
    tenantId: string,
    userId: string,
    sourceType: FinancialObligationSourceType,
    sourceId: string,
  ): Promise<FinancialObligationEntity | null> {
    const accessFilter =
      sourceType === FinancialObligationSourceType.CREDIT_CARD_INVOICE ||
      sourceType === FinancialObligationSourceType.RECURRING_BILL_OCCURRENCE ||
      sourceType === FinancialObligationSourceType.INSTALLMENT ||
      sourceType === FinancialObligationSourceType.VEHICLE_OPERATION
        ? {
            tenant: {
              members: {
                some: { userId, status: 'ACTIVE' as const },
              },
            },
          }
        : {
            account: {
              accountMembers: {
                some: { userId, status: 'ACTIVE' as const },
              },
            },
          };

    const obligation = await this.prisma.financialObligation.findFirst({
      where: {
        tenantId,
        sourceType: sourceType as PrismaFinancialObligationSourceType,
        sourceId,
        ...accessFilter,
      },
      include: { settlements: true },
    });

    return obligation ? this.toDomain(obligation) : null;
  }
  /** Lista as ocorrências que satisfaçam os filtros informados. */
  async findMany(
    tenantId: string,
    userId: string,
    filters: FinancialObligationFilters,
  ): Promise<FinancialObligationEntity[]> {
    const obligations = await this.prisma.financialObligation.findMany({
      where: {
        tenantId,

        ...(filters.domain
          ? {
              category: {
                is: { domains: { some: { domain: filters.domain } } },
              },
            }
          : {}),
        OR: [
          {
            account: {
              accountMembers: {
                some: { userId, status: 'ACTIVE' },
              },
            },
          },
          {
            sourceType: {
              in: [
                PrismaFinancialObligationSourceType.CREDIT_CARD_INVOICE,
                PrismaFinancialObligationSourceType.RECURRING_BILL_OCCURRENCE,
                PrismaFinancialObligationSourceType.INSTALLMENT,
                PrismaFinancialObligationSourceType.VEHICLE_OPERATION,
              ],
            },
            tenant: {
              members: {
                some: { userId, status: 'ACTIVE' },
              },
            },
          },
        ],
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.sourceType ? { sourceType: filters.sourceType } : {}),
        ...(filters.accountId ? { accountId: filters.accountId } : {}),
        ...(filters.startDate || filters.endDate
          ? {
              dueDate: {
                ...(filters.startDate ? { gte: filters.startDate } : {}),
                ...(filters.endDate ? { lte: filters.endDate } : {}),
              },
            }
          : {}),
      },
      include: { settlements: true },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    });

    return obligations.map((obligation) => this.toDomain(obligation));
  }
  /** Executa a operação find Many Paginated sobre o contexto informado. */
  async findManyPaginated(
    tenantId: string,
    userId: string,
    filters: Parameters<FinancialObligationRepository['findManyPaginated']>[2],
  ) {
    const page = Math.max(1, Math.floor(filters.page ?? 1));
    const limit = Math.min(100, Math.max(1, Math.floor(filters.limit ?? 20)));

    const where: import('@prisma/client').Prisma.FinancialObligationWhereInput =
      {
        tenantId,
        ...(filters.domain
          ? {
              category: {
                is: {
                  domains: { some: { domain: filters.domain } },
                },
              },
            }
          : {}),
        OR: [
          {
            account: {
              is: {
                accountMembers: {
                  some: { userId, status: 'ACTIVE' },
                },
              },
            },
          },
          {
            sourceType: {
              in: [
                PrismaFinancialObligationSourceType.CREDIT_CARD_INVOICE,
                PrismaFinancialObligationSourceType.RECURRING_BILL_OCCURRENCE,
                PrismaFinancialObligationSourceType.INSTALLMENT,
                PrismaFinancialObligationSourceType.VEHICLE_OPERATION,
              ],
            },
            tenant: {
              members: {
                some: { userId, status: 'ACTIVE' },
              },
            },
          },
        ],
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.sourceType ? { sourceType: filters.sourceType } : {}),
        ...(filters.accountId ? { accountId: filters.accountId } : {}),
        ...(filters.startDate || filters.endDate
          ? {
              dueDate: {
                ...(filters.startDate ? { gte: filters.startDate } : {}),
                ...(filters.endDate ? { lte: filters.endDate } : {}),
              },
            }
          : {}),
      };

    const [records, summaryRecords] = await Promise.all([
      this.prisma.financialObligation.findMany({
        where,
        include: { settlements: true },
        orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.financialObligation.findMany({
        where,
        select: {
          amount: true,
          status: true,
          dueDate: true,
          settledAt: true,
          settlements: {
            where: { reversedAt: null },
            select: { principalAmount: true },
          },
        },
      }),
    ]);

    const toCents = (value: unknown): bigint => {
      const decimal = String(value ?? '0');
      const [whole, fraction = ''] = decimal.split('.');
      const normalized = (fraction + '00').slice(0, 2);
      return BigInt(whole) * 100n + BigInt(normalized);
    };

    const money = (value: bigint): string => {
      const absolute = value < 0n ? -value : value;
      const formatted = `${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`;
      return value < 0n ? `-${formatted}` : formatted;
    };

    const now = new Date();

    let totalRemaining = 0n;
    let overdueRemaining = 0n;
    let pendingCount = 0;
    let partiallySettledCount = 0;
    let settledCount = 0;
    let canceledCount = 0;
    let overdueCount = 0;

    let earlyCount = 0;
    let earlyAmount = 0n;
    let onTimeCount = 0;
    let onTimeAmount = 0n;
    let installmentOverdueCount = 0;
    let installmentOverdueAmount = 0n;
    let currentCount = 0;
    let currentAmount = 0n;

    const todayKey = now.toISOString().slice(0, 10);

    for (const item of summaryRecords) {
      const status = item.status as string;

      if (status === 'PENDING') pendingCount++;
      if (status === 'PARTIALLY_SETTLED') partiallySettledCount++;
      if (status === 'SETTLED') settledCount++;
      if (status === 'CANCELED') canceledCount++;

      const principalSettled = item.settlements.reduce(
        (total, settlement) => total + toCents(settlement.principalAmount),
        0n,
      );

      const remaining = [toCents(item.amount) - principalSettled, 0n].reduce(
        (a, b) => (a > b ? a : b),
      );

      const isOpen = status === 'PENDING' || status === 'PARTIALLY_SETTLED';

      if (
        filters.sourceType === PrismaFinancialObligationSourceType.INSTALLMENT
      ) {
        const dueDateKey = item.dueDate.toISOString().slice(0, 10);

        if (status === 'SETTLED' && item.settledAt) {
          const settledDateKey = item.settledAt.toISOString().slice(0, 10);

          if (settledDateKey < dueDateKey) {
            earlyCount++;
            earlyAmount += principalSettled;
          } else if (settledDateKey > dueDateKey) {
            installmentOverdueCount++;
            installmentOverdueAmount += principalSettled;
          } else {
            onTimeCount++;
            onTimeAmount += principalSettled;
          }
        } else if (isOpen) {
          if (dueDateKey < todayKey) {
            installmentOverdueCount++;
            installmentOverdueAmount += remaining;
          } else {
            currentCount++;
            currentAmount += remaining;
          }
        }
      }

      if (isOpen) {
        totalRemaining += remaining;

        if (item.dueDate < now) {
          overdueCount++;
          overdueRemaining += remaining;
        }
      }
    }

    const totalItems = summaryRecords.length;

    return {
      data: records.map((record) => this.toDomain(record)),
      pagination: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
      summary: {
        totalCount: totalItems,
        pendingCount,
        partiallySettledCount,
        settledCount,
        canceledCount,
        totalRemainingAmount: money(totalRemaining),
        overdueCount,
        overdueRemainingAmount: money(overdueRemaining),
        ...(filters.sourceType ===
        PrismaFinancialObligationSourceType.INSTALLMENT
          ? {
              installmentPaymentStatus: {
                earlyCount,
                earlyAmount: money(earlyAmount),
                onTimeCount,
                onTimeAmount: money(onTimeAmount),
                overdueCount: installmentOverdueCount,
                overdueAmount: money(installmentOverdueAmount),
                currentCount,
                currentAmount: money(currentAmount),
              },
            }
          : {}),
      },
    };
  }

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  async update(
    obligation: FinancialObligationEntity,
  ): Promise<FinancialObligationEntity> {
    const updated = await this.prisma.financialObligation.updateMany({
      where: {
        id: obligation.id,
        tenantId: obligation.tenantId,
        status: FinancialObligationStatus.PENDING,
      },
      data: this.toUpdateData(obligation),
    });
    if (updated.count !== 1) {
      throw new ConflictException('O compromisso não está mais pendente.');
    }
    const persisted = await this.prisma.financialObligation.findFirst({
      where: { id: obligation.id, tenantId: obligation.tenantId },
    });
    if (!persisted) {
      throw new NotFoundException('Compromisso não encontrado neste Espaço.');
    }
    return this.toDomain(persisted);
  }

  /** Cancela a ocorrência, respeitando as regras de estado vigentes. */
  async cancel(obligation: FinancialObligationEntity): Promise<void> {
    const canceled = await this.prisma.financialObligation.updateMany({
      where: {
        id: obligation.id,
        tenantId: obligation.tenantId,
        status: FinancialObligationStatus.PENDING,
        transactionId: null,
      },
      data: { status: FinancialObligationStatus.CANCELED },
    });
    if (canceled.count !== 1) {
      throw new ConflictException('O compromisso não está mais pendente.');
    }
  }

  /** Registra a liquidação da obrigação e atualiza seu estado. */
  async settle(
    obligation: FinancialObligationEntity,
    options: SettleFinancialObligationOptions,
  ): Promise<FinancialObligationEntity> {
    const settlement = options.settlement;

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const current = await tx.financialObligation.findFirst({
            where: {
              id: obligation.id,
              tenantId: obligation.tenantId,
              status: {
                in: [
                  PrismaFinancialObligationStatus.PENDING,
                  PrismaFinancialObligationStatus.PARTIALLY_SETTLED,
                ],
              },
            },
            include: { settlements: true },
          });

          if (!current) {
            throw new ConflictException(
              'Este compromisso não está mais disponível para liquidação.',
            );
          }

          const isCardInvoice = current.sourceType === 'CREDIT_CARD_INVOICE';

          // A fatura não pode receber pagamentos, nem parciais, antes do fechamento.
          // A validação ocorre antes de qualquer efeito financeiro da liquidação.
          if (isCardInvoice) {
            if (!current.sourceId) {
              throw new ConflictException(
                'A obrigação não possui uma fatura de cartão associada.',
              );
            }

            const invoice = await tx.creditCardInvoice.findFirst({
              where: {
                id: current.sourceId,
                tenantId: current.tenantId,
              },
              select: { closingDate: true, status: true },
            });

            if (!invoice) {
              throw new NotFoundException(
                'Fatura de cartão não encontrada neste Espaço.',
              );
            }

            if (invoice.status === 'PAID') {
              throw new ConflictException('Esta fatura já está paga.');
            }

            if (this.isBeforeInvoiceClosingDate(invoice.closingDate)) {
              throw new BadRequestException(
                'A fatura só poderá ser paga a partir da data de fechamento.',
              );
            }
          }

          const currentObligation = this.toDomain(current);

          try {
            currentObligation.registerSettlement(settlement);
          } catch (error) {
            throw new BadRequestException(
              error instanceof Error ? error.message : 'Liquidação inválida.',
            );
          }

          const isVehicleOperation = current.sourceType === 'VEHICLE_OPERATION';

          // Operações de veículos não possuem conta de referência obrigatória;
          // a conta é escolhida no momento em que a obrigação é liquidada.
          const allowsAlternativeAccount =
            isCardInvoice ||
            isVehicleOperation ||
            current.sourceType === 'RECURRING_BILL_OCCURRENCE' ||
            current.sourceType === 'INSTALLMENT';

          if (!isCardInvoice && !current.categoryId) {
            throw new ConflictException(
              'A categoria da obrigação não está disponível para liquidação.',
            );
          }

          if (
            !allowsAlternativeAccount &&
            settlement.accountId !== current.accountId
          ) {
            throw new BadRequestException(
              'A conta utilizada deve ser a conta de referência do compromisso.',
            );
          }

          if (
            isCardInvoice &&
            current.type !== PrismaFinancialObligationType.PAYABLE
          ) {
            throw new BadRequestException(
              'Uma fatura de cartão deve ser um compromisso a pagar.',
            );
          }

          const account = await tx.account.findFirst({
            where: {
              id: settlement.accountId,
              tenantId: current.tenantId,
              archivedAt: null,
              status: 'ACTIVE',
            },
          });

          if (!account) {
            throw new NotFoundException(
              'Conta financeira não encontrada neste Espaço.',
            );
          }

          const membership = await tx.accountMember.findFirst({
            where: {
              accountId: account.id,
              userId: settlement.userId,
              status: 'ACTIVE',
            },
          });

          if (!membership || membership.role === 'VIEWER') {
            throw new ForbiddenException(
              'Você não tem permissão para liquidar este compromisso.',
            );
          }

          if (!isCardInvoice) {
            const expectedCategoryType =
              current.type === PrismaFinancialObligationType.PAYABLE
                ? CategoryType.EXPENSE
                : CategoryType.INCOME;

            const category = await tx.category.findFirst({
              where: {
                id: current.categoryId!,
                tenantId: current.tenantId,
                deletedAt: null,
                type: expectedCategoryType,
              },
            });

            if (!category) {
              throw new BadRequestException(
                'A categoria não corresponde ao compromisso.',
              );
            }

            if (current.subCategoryId) {
              const subCategory = await tx.subCategory.findFirst({
                where: {
                  id: current.subCategoryId,
                  categoryId: category.id,
                  deletedAt: null,
                },
              });

              if (!subCategory) {
                throw new BadRequestException(
                  'A subcategoria não está disponível.',
                );
              }
            }
          }

          const cashAmount = new Prisma.Decimal(settlement.settledAmount);
          const hasCashMovement = cashAmount.greaterThan(0);

          if (isCardInvoice && settlement.transactionId) {
            throw new BadRequestException(
              'O pagamento de fatura de cartão não pode ser vinculado a uma transação.',
            );
          }

          if (settlement.transactionId && !hasCashMovement) {
            throw new BadRequestException(
              'Uma liquidação sem movimentação financeira não pode vincular uma transação.',
            );
          }

          if (isCardInvoice) {
            if (hasCashMovement) {
              const description =
                options.description?.trim() ||
                current.description ||
                current.title;

              await tx.ledgerEntry.create({
                data: {
                  tenantId: current.tenantId,
                  userId: settlement.userId,
                  accountId: account.id,
                  type: LedgerEntryType.DEBIT,
                  amount: cashAmount,
                  description,
                  referenceId: settlement.id,
                  referenceType:
                    LedgerReferenceType.CREDIT_CARD_INVOICE_PAYMENT,
                  effectiveAt: settlement.settledAt,
                },
              });

              const updatedAccount = await tx.account.updateMany({
                where: {
                  id: account.id,
                  tenantId: current.tenantId,
                  archivedAt: null,
                  status: 'ACTIVE',
                },
                data: {
                  balance: { decrement: cashAmount },
                },
              });

              if (updatedAccount.count !== 1) {
                throw new ConflictException(
                  'Não foi possível atualizar o saldo da conta.',
                );
              }
            }
          } else {
            const transactionType =
              current.type === PrismaFinancialObligationType.PAYABLE
                ? TransactionType.EXPENSE
                : TransactionType.INCOME;

            let transactionId: string | null = null;

            if (hasCashMovement && settlement.transactionId) {
              const existing = await tx.transaction.findFirst({
                where: {
                  id: settlement.transactionId,
                  tenantId: current.tenantId,
                  deletedAt: null,
                },
              });

              if (!existing) {
                throw new NotFoundException(
                  'Transação não encontrada neste Espaço.',
                );
              }

              if (
                existing.accountId !== account.id ||
                existing.categoryId !== current.categoryId ||
                existing.subCategoryId !== current.subCategoryId ||
                existing.type !== transactionType ||
                !new Prisma.Decimal(existing.amount).equals(cashAmount)
              ) {
                throw new BadRequestException(
                  'A transação não corresponde ao valor e à classificação desta liquidação.',
                );
              }

              transactionId = existing.id;
            }

            if (hasCashMovement && !transactionId) {
              const description =
                options.description?.trim() ||
                current.description ||
                current.title;

              const transaction = await tx.transaction.create({
                data: {
                  tenantId: current.tenantId,
                  userId: settlement.userId,
                  accountId: account.id,
                  categoryId: current.categoryId!,
                  subCategoryId: current.subCategoryId,
                  title: current.title,
                  amount: cashAmount,
                  type: transactionType,
                  date: settlement.settledAt,
                  description,
                },
              });

              transactionId = transaction.id;
              settlement.linkTransaction(transaction.id);

              await tx.ledgerEntry.create({
                data: {
                  tenantId: current.tenantId,
                  userId: settlement.userId,
                  accountId: account.id,
                  type:
                    transactionType === TransactionType.INCOME
                      ? LedgerEntryType.CREDIT
                      : LedgerEntryType.DEBIT,
                  amount: cashAmount,
                  description,
                  referenceId: transaction.id,
                  referenceType: LedgerReferenceType.TRANSACTION,
                  effectiveAt: settlement.settledAt,
                },
              });

              const updatedAccount = await tx.account.updateMany({
                where: {
                  id: account.id,
                  tenantId: current.tenantId,
                  archivedAt: null,
                  status: 'ACTIVE',
                },
                data:
                  transactionType === TransactionType.INCOME
                    ? { balance: { increment: cashAmount } }
                    : { balance: { decrement: cashAmount } },
              });

              if (updatedAccount.count !== 1) {
                throw new ConflictException(
                  'Não foi possível atualizar o saldo da conta.',
                );
              }
            }
          }

          const persistedSettlement =
            await tx.financialObligationSettlement.create({
              data: {
                id: settlement.id,
                obligationId: settlement.obligationId,
                tenantId: settlement.tenantId,
                userId: settlement.userId,
                accountId: settlement.accountId,
                transactionId: settlement.transactionId,
                principalAmount: new Prisma.Decimal(settlement.principalAmount),
                interestAmount: new Prisma.Decimal(settlement.interestAmount),
                feeAmount: new Prisma.Decimal(settlement.feeAmount),
                discountAmount: new Prisma.Decimal(settlement.discountAmount),
                settledAmount: cashAmount,
                paymentMethod:
                  settlement.paymentMethod as PrismaFinancialPaymentMethod | null,
                settledAt: settlement.settledAt,
                createdAt: settlement.createdAt,
              },
            });

          const updated = await tx.financialObligation.updateMany({
            where: {
              id: current.id,
              tenantId: current.tenantId,
              status: current.status,
              transactionId: current.transactionId,
              updatedAt: current.updatedAt,
            },
            data: {
              status: currentObligation.status,
              settledAt: currentObligation.settledAt,
            },
          });

          if (updated.count !== 1) {
            throw new ConflictException(
              'O compromisso foi alterado durante a liquidação. Tente novamente.',
            );
          }

          // O veículo só é marcado como pago quando a obrigação inteira
          // estiver liquidada. Pagamentos parciais mantêm o status PENDING.
          if (
            isVehicleOperation &&
            currentObligation.status === PrismaFinancialObligationStatus.SETTLED
          ) {
            if (!current.sourceId) {
              throw new ConflictException(
                'A obrigação não possui uma operação de veículo associada.',
              );
            }

            const updatedVehicleOperation =
              await tx.vehicleOperation.updateMany({
                where: {
                  id: current.sourceId,
                  tenantId: current.tenantId,
                  financialStatus: 'PENDING',
                },
                data: {
                  financialStatus: 'PAID',
                },
              });

            if (updatedVehicleOperation.count !== 1) {
              throw new ConflictException(
                'Não foi possível atualizar o status financeiro da operação do veículo.',
              );
            }
          }

          if (
            isCardInvoice &&
            currentObligation.status === PrismaFinancialObligationStatus.SETTLED
          ) {
            if (!current.sourceId) {
              throw new ConflictException(
                'A obrigação não possui uma fatura de cartão associada.',
              );
            }

            const updatedInvoice = await tx.creditCardInvoice.updateMany({
              where: {
                id: current.sourceId,
                tenantId: current.tenantId,
                status: { in: ['OPEN', 'CLOSED'] },
              },
              data: { status: 'PAID' },
            });

            if (updatedInvoice.count !== 1) {
              throw new ConflictException(
                'A fatura associada não foi encontrada ou não pode ser marcada como paga.',
              );
            }
          }

          return new FinancialObligationEntity({
            ...this.toProps(currentObligation),
            transactionId: current.transactionId,
            settlements: [
              ...currentObligation.settlements.filter(
                (item) => item.id !== persistedSettlement.id,
              ),
              settlement,
            ],
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ConflictException(
          'Conflito ao liquidar o compromisso. Tente novamente.',
        );
      }
      throw error;
    }
  }

  /**
   * Compara a data civil de fechamento com o dia atual em São Paulo.
   * closingDate é persistida como meia-noite UTC; usar diretamente o fuso
   * local deslocaria o dia para a véspera.
   */
  private isBeforeInvoiceClosingDate(closingDate: Date): boolean {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());

    const year = parts.find((part) => part.type === 'year')?.value ?? '';
    const month = parts.find((part) => part.type === 'month')?.value ?? '';
    const day = parts.find((part) => part.type === 'day')?.value ?? '';

    const todayKey = `${year}-${month}-${day}`;
    const closingDateKey = closingDate.toISOString().slice(0, 10);

    return todayKey < closingDateKey;
  }

  private toCreateData(obligation: FinancialObligationEntity) {
    return {
      id: obligation.id,
      tenantId: obligation.tenantId,
      userId: obligation.userId,
      accountId: obligation.accountId,
      categoryId: obligation.categoryId,
      subCategoryId: obligation.subCategoryId,
      sourceType: obligation.sourceType as PrismaFinancialObligationSourceType,
      sourceId: obligation.sourceId,
      type: obligation.type,
      status: obligation.status,
      title: obligation.title,
      counterparty: obligation.counterparty,
      amount: new Prisma.Decimal(obligation.amount),
      dueDate: obligation.dueDate,
      description: obligation.description,
    };
  }

  private isSourceUniqueConflict(error: unknown): boolean {
    if (
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== 'P2002'
    ) {
      return false;
    }

    const target = error.meta?.target;

    if (Array.isArray(target)) {
      return ['tenantId', 'sourceType', 'sourceId'].every((field) =>
        target.includes(field),
      );
    }

    return (
      typeof target === 'string' &&
      target.includes('FinancialObligation_tenantId_sourceType_sourceId_key')
    );
  }

  private toUpdateData(obligation: FinancialObligationEntity) {
    return {
      accountId: obligation.accountId,
      categoryId: obligation.categoryId,
      subCategoryId: obligation.subCategoryId,
      type: obligation.type,
      title: obligation.title,
      counterparty: obligation.counterparty,
      amount: new Prisma.Decimal(obligation.amount),
      dueDate: obligation.dueDate,
      description: obligation.description,
    };
  }

  private toProps(obligation: FinancialObligationEntity) {
    return {
      id: obligation.id,
      tenantId: obligation.tenantId,
      userId: obligation.userId,
      accountId: obligation.accountId,
      categoryId: obligation.categoryId,
      subCategoryId: obligation.subCategoryId,
      transactionId: obligation.transactionId,
      sourceType: obligation.sourceType,
      sourceId: obligation.sourceId,
      type: obligation.type,
      status: obligation.status,
      title: obligation.title,
      counterparty: obligation.counterparty,
      amount: obligation.amount,
      dueDate: obligation.dueDate,
      settledAt: obligation.settledAt,
      description: obligation.description,
      createdAt: obligation.createdAt,
      updatedAt: obligation.updatedAt,
    };
  }

  private toDomain(raw: any): FinancialObligationEntity {
    const settlements = (raw.settlements ?? []).map(
      (item: any) =>
        new FinancialObligationSettlementEntity({
          id: item.id,
          obligationId: item.obligationId,
          tenantId: item.tenantId,
          userId: item.userId,
          accountId: item.accountId,
          principalAmount: item.principalAmount.toFixed(2),
          interestAmount: item.interestAmount.toFixed(2),
          feeAmount: item.feeAmount.toFixed(2),
          discountAmount: item.discountAmount.toFixed(2),
          paymentMethod: item.paymentMethod as FinancialPaymentMethod | null,
          settledAt: item.settledAt,
          transactionId: item.transactionId,
          createdAt: item.createdAt,
          reversedAt: item.reversedAt,
        }),
    );

    return new FinancialObligationEntity({
      id: raw.id,
      tenantId: raw.tenantId,
      userId: raw.userId,
      accountId: raw.accountId,
      categoryId: raw.categoryId,
      subCategoryId: raw.subCategoryId,
      transactionId: raw.transactionId,
      sourceType: raw.sourceType as FinancialObligationSourceType,
      sourceId: raw.sourceId,
      type: raw.type as FinancialObligationType,
      status: raw.status as FinancialObligationStatus,
      title: raw.title,
      counterparty: raw.counterparty,
      amount: raw.amount.toFixed(2),
      dueDate: raw.dueDate,
      settledAt: raw.settledAt,
      description: raw.description,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      settlements,
    });
  }
}
