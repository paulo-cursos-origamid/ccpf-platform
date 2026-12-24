import { runSerializableTransaction } from './run-serializable-transaction';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LedgerEntry, LedgerEntryType, LedgerReferenceType, Prisma } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

/** Implementa o caso de uso Reverse Transaction, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class ReverseTransactionUseCase {
  constructor(private readonly prisma: PrismaService) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: { id: string; tenantId: string; userId: string }) {
    return runSerializableTransaction(
      this.prisma,
      async (tx) => {
        const transaction = await tx.transaction.findFirst({
          where: { id: input.id, tenantId: input.tenantId, deletedAt: null },
        });
        if (!transaction) {
          throw new NotFoundException('Transação não encontrada neste Espaço.');
        }

        // Uma despesa dividida gera um lançamento por conta.
        // O estorno precisa reverter todos eles atomicamente, sem criar transações duplicadas.
        const originals = await tx.ledgerEntry.findMany({
          where: {
            tenantId: input.tenantId,
            referenceId: transaction.id,
            referenceType: LedgerReferenceType.TRANSACTION,
          },
          orderBy: { createdAt: 'asc' },
        });

        const expectedType =
          transaction.type === 'INCOME'
            ? LedgerEntryType.CREDIT
            : LedgerEntryType.DEBIT;

        const originalTotal = originals.reduce(
          (total, entry) => total.plus(entry.amount),
          new Prisma.Decimal(0),
        );

        if (
          originals.length === 0 ||
          originals.some(
            (entry) => entry.type !== expectedType || entry.reversedAt !== null,
          ) ||
          !originalTotal.equals(new Prisma.Decimal(transaction.amount))
        ) {
          throw new ConflictException(
            'Os lançamentos contábeis originais estão ausentes ou inconsistentes.',
          );
        }

        // Cada conta precisa continuar pertencendo ao Espaço e acessível ao usuário.
        const reversals: LedgerEntry[] = [];

        for (const original of originals) {
          const account = await tx.account.findFirst({
            where: { id: original.accountId, tenantId: input.tenantId },
          });

          if (!account) {
            throw new NotFoundException('Uma das contas originais não foi encontrada.');
          }

          const membership = await tx.accountMember.findFirst({
            where: {
              accountId: account.id,
              userId: input.userId,
              status: 'ACTIVE',
            },
            select: { accountId: true },
          });

          if (!membership) {
            throw new ForbiddenException(
              'Você não tem acesso ativo a uma das contas originais.',
            );
          }

          const marked = await tx.ledgerEntry.updateMany({
            where: {
              id: original.id,
              tenantId: input.tenantId,
              reversedAt: null,
            },
            data: { reversedAt: new Date() },
          });

          if (marked.count !== 1) {
            throw new ConflictException('Esta transação já foi estornada.');
          }

          const reversal = await tx.ledgerEntry.create({
            data: {
              tenantId: input.tenantId,
              userId: input.userId,
              accountId: original.accountId,
              type:
                original.type === LedgerEntryType.CREDIT
                  ? LedgerEntryType.DEBIT
                  : LedgerEntryType.CREDIT,
              amount: original.amount,
              description: `Estorno da transação ${transaction.id}`,
              referenceId: original.id,
              referenceType: LedgerReferenceType.REVERSAL,
              reversalOfId: original.id,
            },
          });
          reversals.push(reversal);

          const balance = await tx.account.updateMany({
            where: { id: account.id, tenantId: input.tenantId },
            data: {
              balance:
                original.type === LedgerEntryType.CREDIT
                  ? { decrement: original.amount }
                  : { increment: original.amount },
            },
          });

          if (balance.count !== 1) {
            throw new ConflictException('Não foi possível atualizar o saldo.');
          }
        }

        const deleted = await tx.transaction.updateMany({
          where: {
            id: transaction.id,
            tenantId: input.tenantId,
            deletedAt: null,
          },
          data: { deletedAt: new Date() },
        });
        if (deleted.count !== 1) {
          throw new ConflictException('A transação já foi alterada.');
        }

        // Mantém o histórico do veículo sincronizado com o estorno financeiro.
        await tx.vehicleOperation.updateMany({
          where: {
            tenantId: input.tenantId,
            transactionId: transaction.id,
            financialStatus: 'PAID',
          },
          data: { financialStatus: 'REVERSED' },
        });

        // Recalcula a obrigação de veículo quando uma de suas liquidações é estornada.
        // O histórico da liquidação permanece preservado, mas deixa de compor o total pago.
        const vehicleSettlement =
          await tx.financialObligationSettlement.findFirst({
            where: {
              tenantId: input.tenantId,
              transactionId: transaction.id,
              reversedAt: null,
              obligation: {
                sourceType: 'VEHICLE_OPERATION',
              },
            },
            select: {
              id: true,
              obligation: {
                select: {
                  id: true,
                  amount: true,
                  sourceId: true,
                },
              },
            },
          });

        if (vehicleSettlement) {
          const reversedSettlement =
            await tx.financialObligationSettlement.updateMany({
              where: {
                id: vehicleSettlement.id,
                tenantId: input.tenantId,
                reversedAt: null,
              },
              data: { reversedAt: new Date() },
            });

          if (reversedSettlement.count !== 1) {
            throw new ConflictException(
              'Não foi possível reverter a liquidação da operação do veículo.',
            );
          }

          const activeSettlements =
            await tx.financialObligationSettlement.findMany({
              where: {
                tenantId: input.tenantId,
                obligationId: vehicleSettlement.obligation.id,
                reversedAt: null,
              },
              select: {
                principalAmount: true,
                settledAt: true,
              },
              orderBy: { settledAt: 'desc' },
            });

          const settledPrincipal = activeSettlements.reduce(
            (total, item) => total.plus(item.principalAmount),
            new Prisma.Decimal(0),
          );
          const obligationAmount = new Prisma.Decimal(
            vehicleSettlement.obligation.amount,
          );

          const nextStatus = settledPrincipal.isZero()
            ? 'PENDING'
            : settledPrincipal.greaterThanOrEqualTo(obligationAmount)
              ? 'SETTLED'
              : 'PARTIALLY_SETTLED';

          const updatedObligation =
            await tx.financialObligation.updateMany({
              where: {
                id: vehicleSettlement.obligation.id,
                tenantId: input.tenantId,
              },
              data: {
                status: nextStatus,
                settledAt:
                  nextStatus === 'SETTLED'
                    ? activeSettlements[0]?.settledAt ?? null
                    : null,
              },
            });

          if (updatedObligation.count !== 1) {
            throw new ConflictException(
              'Não foi possível atualizar a obrigação da operação do veículo.',
            );
          }

          if (!vehicleSettlement.obligation.sourceId) {
            throw new ConflictException(
              'A obrigação não possui uma operação de veículo associada.',
            );
          }

          // A operação só permanece PAID se ainda houver liquidações suficientes
          // para quitar integralmente a obrigação após o estorno.
          const updatedVehicleOperation =
            await tx.vehicleOperation.updateMany({
              where: {
                id: vehicleSettlement.obligation.sourceId,
                tenantId: input.tenantId,
                financialStatus: {
                  in: ['PENDING', 'PAID'],
                },
              },
              data: {
                financialStatus:
                  nextStatus === 'SETTLED' ? 'PAID' : 'PENDING',
              },
            });

          if (updatedVehicleOperation.count !== 1) {
            throw new ConflictException(
              'Não foi possível sincronizar o status financeiro da operação do veículo.',
            );
          }
        }

        // Reabre o vencimento recorrente vinculado à transação.
        const recurringOccurrence =
          await tx.recurringBillOccurrence.findFirst({
            where: {
              tenantId: input.tenantId,
              transactionId: transaction.id,
            },
          });

        if (recurringOccurrence) {
          // A liquidação é preservada para auditoria, mas deixa de compor os valores pagos.
          const obligation = await tx.financialObligation.findFirst({
            where: {
              tenantId: input.tenantId,
              sourceType: 'RECURRING_BILL_OCCURRENCE',
              sourceId: recurringOccurrence.id,
            },
            select: { id: true, amount: true },
          });

          if (obligation) {
            const reversedSettlement =
              await tx.financialObligationSettlement.updateMany({
                where: {
                  tenantId: input.tenantId,
                  obligationId: obligation.id,
                  transactionId: transaction.id,
                  reversedAt: null,
                },
                data: { reversedAt: new Date() },
              });

            if (reversedSettlement.count !== 1) {
              throw new ConflictException(
                'Não foi possível reverter a liquidação da recorrência.',
              );
            }

            const activeSettlements =
              await tx.financialObligationSettlement.findMany({
                where: {
                  tenantId: input.tenantId,
                  obligationId: obligation.id,
                  reversedAt: null,
                },
                select: { principalAmount: true, settledAt: true },
                orderBy: { settledAt: 'desc' },
              });

            const settledPrincipal = activeSettlements.reduce(
              (total, item) => total.plus(item.principalAmount),
              new Prisma.Decimal(0),
            );
            const amount = new Prisma.Decimal(obligation.amount);

            const nextStatus = settledPrincipal.isZero()
              ? 'PENDING'
              : settledPrincipal.greaterThanOrEqualTo(amount)
                ? 'SETTLED'
                : 'PARTIALLY_SETTLED';

            const updatedObligation =
              await tx.financialObligation.updateMany({
                where: {
                  id: obligation.id,
                  tenantId: input.tenantId,
                },
                data: {
                  status: nextStatus,
                  settledAt:
                    nextStatus === 'SETTLED'
                      ? activeSettlements[0]?.settledAt ?? null
                      : null,
                },
              });

            if (updatedObligation.count !== 1) {
              throw new ConflictException(
                'Não foi possível atualizar a obrigação recorrente.',
              );
            }
          }

          const reopened = await tx.recurringBillOccurrence.updateMany({
            where: {
              id: recurringOccurrence.id,
              tenantId: input.tenantId,
              transactionId: transaction.id,
              status: 'PAID',
            },
            data: {
              status: 'PENDING',
              transactionId: null,
              paidAmount: null,
              paidAt: null,
            },
          });

          if (reopened.count !== 1) {
            throw new ConflictException(
              'Não foi possível reabrir o vencimento recorrente.',
            );
          }
        }

        // Reabre a parcela vinculada à transação.
        const installment = await tx.installment.findFirst({
          where: {
            tenantId: input.tenantId,
            transactionId: transaction.id,
          },
        });

        if (installment) {
          const reopened = await tx.installment.updateMany({
            where: {
              id: installment.id,
              tenantId: input.tenantId,
              transactionId: transaction.id,
              status: 'PAID',
            },
            data: {
              status: 'PENDING',
              transactionId: null,
              paidAt: null,
            },
          });

          if (reopened.count !== 1) {
            throw new ConflictException(
              'Não foi possível reabrir a parcela.',
            );
          }
        }

        return {
          transactionId: transaction.id,
          reversal: reversals[0],
          reversals,
        };
      },
      'Conflito de concorrência ao estornar a transação. Tente novamente.',
    );
  }
}
