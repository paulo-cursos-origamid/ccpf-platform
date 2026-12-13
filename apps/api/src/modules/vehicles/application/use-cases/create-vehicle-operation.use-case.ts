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
  VehicleFinancialStatus,
  VehicleFuelType,
  VehicleOperationStatus,
  VehicleOperationType,
} from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { runSerializableTransaction } from '../../../transactions/application/run-serializable-transaction';
import { CreateCreditCardPurchaseUseCase } from "../../../credit-cards/application/use-cases/create-credit-card-purchase/create-credit-card-purchase.use-case";
import { CreateVehicleOperationDto } from '../../presentation/dto/create-vehicle-operation.dto';

/**
 * Registra abastecimentos, manutenções e despesas vinculadas a um veículo.
 *
 * Quando há lançamento financeiro, a operação, a transação, o ledger e o
 * saldo da conta são atualizados na mesma transação serializável do banco.
 */
@Injectable()
export class CreateVehicleOperationUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly createCreditCardPurchase?: CreateCreditCardPurchaseUseCase,
  ) {}

  /** Registra a operação e, quando paga, integra seu efeito financeiro atomicamente ao CCPF. */
  async execute(
    tenantId: string,
    userId: string,
    dto: CreateVehicleOperationDto,
  ) {
    // A categoria classifica a obrigação. Conta e forma de pagamento só
    // são necessárias quando o usuário deseja baixar a despesa imediatamente.
    const isCreditCardPayment =
      dto.paymentMethod === FinancialPaymentMethod.CREDIT_CARD;
    const hasAccount = dto.accountId !== undefined;
    const hasPaymentMethod = dto.paymentMethod !== undefined;
    const hasImmediatePayment =
      hasAccount && hasPaymentMethod && !isCreditCardPayment;

    if (isCreditCardPayment) {
      if (dto.type !== VehicleOperationType.MAINTENANCE) {
        throw new BadRequestException(
          "O cartão de crédito está disponível para operações de manutenção.",
        );
      }

      if (!dto.creditCardId) {
        throw new BadRequestException("Selecione o cartão de crédito.");
      }

      if (hasAccount) {
        throw new BadRequestException(
          "Não informe uma conta de saída ao pagar com cartão de crédito.",
        );
      }

      if (
        dto.installmentCount !== undefined &&
        (!Number.isInteger(dto.installmentCount) ||
          dto.installmentCount < 1 ||
          dto.installmentCount > 48)
      ) {
        throw new BadRequestException(
          "Informe uma quantidade de parcelas entre 1 e 48.",
        );
      }
    } else {
      if (dto.creditCardId || dto.installmentCount !== undefined) {
        throw new BadRequestException(
          "Os dados do cartão só podem ser informados em pagamentos no crédito.",
        );
      }

      if (hasAccount !== hasPaymentMethod) {
        throw new BadRequestException(
          "Para pagar a operação no cadastro, informe a conta e a forma de pagamento.",
        );
      }
    }

    const amount = this.resolveAmount(dto);

    if (
      isCreditCardPayment &&
      (!amount || amount.lessThanOrEqualTo(0))
    ) {
      throw new BadRequestException(
        "Informe um valor maior que zero para a manutenção no cartão.",
      );
    }

    if (amount && amount.lessThanOrEqualTo(0)) {
      throw new BadRequestException('O valor da operação deve ser maior que zero.');
    }

    if (
      dto.type === 'FUELING' &&
      !dto.liters &&
      !dto.amount
    ) {
      throw new BadRequestException(
        'Informe os litros abastecidos ou o valor total.',
      );
    }

    if (
      dto.type === 'MAINTENANCE' &&
      !dto.maintenanceType
    ) {
      throw new BadRequestException(
        'Informe a categoria da manutenção.',
      );
    }

    if (
      dto.type === 'EXPENSE' &&
      !dto.expenseCategory
    ) {
      throw new BadRequestException(
        'Informe a categoria da despesa.',
      );
    }

    return runSerializableTransaction(this.prisma, async (tx) => {
      const vehicle = await tx.vehicle.findFirst({
        where: {
          id: dto.vehicleId,
          tenantId,
          deletedAt: null,
          active: true,
        },
      });

      if (!vehicle) {
        throw new NotFoundException(
          'Veículo não encontrado ou inativo neste Espaço.',
        );
      }

      // O combustível registrado deve ser compatível com a configuração do veículo.
      // FLEX e HYBRID aceitam mais de uma opção; os demais tipos são restritos.
      if (dto.type === VehicleOperationType.FUELING) {
        if (!dto.fuelType) {
          throw new BadRequestException(
            'Informe o combustível utilizado no abastecimento.',
          );
        }

        const compatibleFuelTypes: Record<VehicleFuelType, VehicleFuelType[]> = {
          FLEX: [VehicleFuelType.GASOLINE, VehicleFuelType.ETHANOL],
          GASOLINE: [VehicleFuelType.GASOLINE],
          ETHANOL: [VehicleFuelType.ETHANOL],
          DIESEL: [VehicleFuelType.DIESEL],
          GNV: [VehicleFuelType.GNV],
          ELECTRIC: [VehicleFuelType.ELECTRIC],
          HYBRID: [
            VehicleFuelType.GASOLINE,
            VehicleFuelType.ETHANOL,
            VehicleFuelType.ELECTRIC,
          ],
          OTHER: [
            VehicleFuelType.GASOLINE,
            VehicleFuelType.ETHANOL,
            VehicleFuelType.DIESEL,
            VehicleFuelType.GNV,
            VehicleFuelType.ELECTRIC,
            VehicleFuelType.OTHER,
          ],
        };

        if (!compatibleFuelTypes[vehicle.fuelType].includes(dto.fuelType)) {
          throw new BadRequestException(
            'O combustível informado não é compatível com o tipo de combustível do veículo.',
          );
        }
      }

      // Registros retroativos são permitidos; o odômetro atual só avança quando
      // a nova leitura supera o maior valor já registrado no cadastro do veículo.
      let transactionId: string | null = null;
      let creditCardPurchaseId: string | null = null;
      let financialStatus: VehicleFinancialStatus = amount
        ? isCreditCardPayment
          ? VehicleFinancialStatus.PAID
          : VehicleFinancialStatus.PENDING
        : VehicleFinancialStatus.NOT_APPLICABLE;

      let category: { id: string } | null = null;

      if (amount) {
        if (!dto.categoryId) {
          throw new BadRequestException(
            'Informe a categoria de despesas vinculada ao domínio Veículos.',
          );
        }

        if (dto.status === VehicleOperationStatus.CANCELED) {
          throw new BadRequestException(
            'Uma operação cancelada não pode gerar uma obrigação financeira.',
          );
        }

        category = await tx.category.findFirst({
          where: {
            id: dto.categoryId,
            tenantId,
            deletedAt: null,
            type: TransactionType.EXPENSE,
            // Mantém compatibilidade com a flag legada e com o vínculo atual de domínio.
            OR: [
              { isVehicleCategory: true },
              { domains: { some: { domain: "VEHICLES" } } },
            ],
          },
          select: { id: true },
        });

        if (!category) {
          throw new BadRequestException(
            'Selecione uma categoria de despesas vinculada ao domínio Veículos.',
          );
        }

        if (dto.subCategoryId) {
          const subCategory = await tx.subCategory.findFirst({
            where: {
              id: dto.subCategoryId,
              categoryId: category.id,
              deletedAt: null,
            },
          });

          if (!subCategory) {
            throw new BadRequestException(
              'A subcategoria não pertence à categoria selecionada.',
            );
          }
        }
      } else if (
        dto.categoryId ||
        dto.subCategoryId ||
        hasImmediatePayment
      ) {
        throw new BadRequestException(
          'Informe um valor para classificar ou lançar financeiramente a operação.',
        );
      }

      if (hasImmediatePayment && amount && category) {
        const account = await tx.account.findFirst({
          where: {
            id: dto.accountId,
            tenantId,
            archivedAt: null,
          },
        });

        if (!account) {
          throw new NotFoundException(
            'Conta financeira não encontrada ou arquivada neste Espaço.',
          );
        }

        const membership = await tx.accountMember.findFirst({
          where: {
            accountId: account.id,
            userId,
            status: 'ACTIVE',
          },
        });

        if (!membership) {
          throw new ForbiddenException(
            'Você não possui acesso ativo à conta financeira selecionada.',
          );
        }

        const transaction = await tx.transaction.create({
          data: {
            tenantId,
            userId,
            accountId: account.id,
            categoryId: category.id,
            subCategoryId: dto.subCategoryId,
            title: dto.title,
            amount,
            type: TransactionType.EXPENSE,
            paymentMethod: dto.paymentMethod,
            date: new Date(dto.date),
            description: dto.description,
          },
        });

        await tx.ledgerEntry.create({
          data: {
            tenantId,
            userId,
            accountId: account.id,
            type: LedgerEntryType.DEBIT,
            amount,
            description: dto.title,
            referenceId: transaction.id,
            referenceType: LedgerReferenceType.TRANSACTION,
          },
        });

        const accountUpdate = await tx.account.updateMany({
          where: {
            id: account.id,
            tenantId,
            archivedAt: null,
          },
          data: {
            balance: { decrement: amount },
          },
        });

        if (accountUpdate.count !== 1) {
          throw new NotFoundException(
            'Não foi possível atualizar o saldo da conta selecionada.',
          );
        }

        transactionId = transaction.id;
        financialStatus = VehicleFinancialStatus.PAID;
      }

      // Cria a compra e as parcelas na mesma transação da manutenção.
      // Assim, uma falha na fatura também desfaz o registro do veículo.
      if (isCreditCardPayment && amount && category) {
        const createCreditCardPurchase = this.createCreditCardPurchase;

        if (!createCreditCardPurchase) {
          throw new BadRequestException(
            "A integração com o módulo de cartões não está disponível.",
          );
        }

        const purchase = await createCreditCardPurchase.execute(
          {
            tenantId,
            userId,
            creditCardId: dto.creditCardId!,
            categoryId: category.id,
            title: dto.title,
            totalAmount: amount.toFixed(2),
            purchaseDate: dto.date,
            installmentCount: dto.installmentCount ?? 1,
            description:
              [dto.description, dto.workshop ? `Oficina: ${dto.workshop}` : undefined]
                .filter(Boolean)
                .join(" | ") || undefined,
          },
          undefined,
          tx,
        );

        creditCardPurchaseId = purchase.id;
      }

      const operation = await tx.vehicleOperation.create({
        data: {
          tenantId,
          userId,
          vehicleId: vehicle.id,
          type: dto.type,
          fuelType:
            dto.type === VehicleOperationType.FUELING ? dto.fuelType! : null,
          status: dto.status ?? VehicleOperationStatus.COMPLETED,
          financialStatus,
          date: new Date(dto.date),
          odometer: dto.odometer,
          title: dto.title,
          description: dto.description,
          amount,
          creditCardPurchaseId,
          liters: dto.liters
            ? new Prisma.Decimal(dto.liters)
            : null,
          pricePerLiter: this.resolvePricePerLiter(dto),
          fullTank: dto.fullTank,
          station: dto.station,
          maintenanceType: dto.maintenanceType,
          workshop: dto.workshop,
          partsCost: dto.partsCost,
          laborCost: dto.laborCost,
          nextMaintenanceDate: dto.nextMaintenanceDate
            ? new Date(dto.nextMaintenanceDate)
            : null,
          nextMaintenanceOdometer: dto.nextMaintenanceOdometer,
          warrantyUntil: dto.warrantyUntil
            ? new Date(dto.warrantyUntil)
            : null,
          expenseCategory: dto.expenseCategory,
          transactionId,
        },
      });

      // Uma operação não paga gera um compromisso no módulo financeiro.
      // A conta fica nula porque será escolhida pelo usuário na liquidação;
      // nenhum lançamento contábil ou alteração de saldo ocorre neste momento.
      if (amount && !hasImmediatePayment && category) {
        await tx.financialObligation.create({
          data: {
            tenantId,
            userId,
            accountId: null,
            categoryId: category.id,
            subCategoryId: dto.subCategoryId ?? null,
            sourceType: 'VEHICLE_OPERATION',
            sourceId: operation.id,
            type: 'PAYABLE',
            status: 'PENDING',
            title: dto.title,
            amount,
            dueDate: new Date(dto.dueDate ?? dto.date),
            description: dto.description,
          },
        });
      }

      // A quilometragem geral nunca retrocede por causa de um registro histórico.
      if (
        dto.odometer !== undefined &&
        dto.odometer > vehicle.currentOdometer
      ) {
        await tx.vehicle.updateMany({
          where: {
            id: vehicle.id,
            tenantId,
            currentOdometer: { lte: dto.odometer },
          },
          data: { currentOdometer: dto.odometer },
        });
      }

      return operation;
    }, 'Não foi possível registrar a operação do veículo devido a um conflito financeiro.');
  }

  /** Calcula o total a partir dos dados do abastecimento ou da manutenção, quando necessário. */
  private resolveAmount(
    dto: CreateVehicleOperationDto,
  ): Prisma.Decimal | null {
    if (dto.amount !== undefined) {
      return new Prisma.Decimal(dto.amount);
    }

    if (
      dto.type === 'FUELING' &&
      dto.liters !== undefined &&
      dto.pricePerLiter !== undefined
    ) {
      return new Prisma.Decimal(dto.liters).mul(
        new Prisma.Decimal(dto.pricePerLiter),
      );
    }

    if (
      dto.type === 'MAINTENANCE' &&
      (dto.partsCost !== undefined || dto.laborCost !== undefined)
    ) {
      return new Prisma.Decimal(dto.partsCost ?? 0).add(
        new Prisma.Decimal(dto.laborCost ?? 0),
      );
    }

    return null;
  }

  /** Deriva o preço por litro quando o usuário informa litros e valor total. */
  private resolvePricePerLiter(
    dto: CreateVehicleOperationDto,
  ): Prisma.Decimal | null {
    if (dto.pricePerLiter !== undefined) {
      return new Prisma.Decimal(dto.pricePerLiter);
    }

    if (
      dto.type === 'FUELING' &&
      dto.liters !== undefined &&
      dto.liters > 0 &&
      dto.amount !== undefined
    ) {
      return new Prisma.Decimal(dto.amount).div(dto.liters);
    }

    return null;
  }
}
