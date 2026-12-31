import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  FinancialPaymentMethod,
  Prisma,
  TransactionType,
  VehicleFinancialStatus,
  VehicleFuelType,
  VehicleOperationStatus,
  VehicleOperationType,
} from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { runSerializableTransaction } from '../../../transactions/application/run-serializable-transaction';
import { CreateFinancialTransactionService } from '../../../transactions/application/create-financial-transaction.service';
import { CreateCreditCardPurchaseUseCase } from '../../../credit-cards/application/use-cases/create-credit-card-purchase/create-credit-card-purchase.use-case';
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
    private readonly financialTransaction: CreateFinancialTransactionService,
    private readonly createCreditCardPurchase?: CreateCreditCardPurchaseUseCase,
  ) {}

  /** Registra a operação e, quando paga, integra seu efeito financeiro atomicamente ao CCPF. */
  async execute(
    tenantId: string,
    userId: string,
    dto: CreateVehicleOperationDto,
  ) {
    // Os campos accountAmount e creditCardAmount ativam o pagamento dividido.
    // Sem eles, o contrato legado (conta, cartão ou obrigação pendente) continua válido.
    const hasSplitPayment =
      dto.accountAmount !== undefined || dto.creditCardAmount !== undefined;
    const isCreditCardPayment =
      !hasSplitPayment &&
      dto.paymentMethod === FinancialPaymentMethod.CREDIT_CARD;
    const hasAccount = dto.accountId !== undefined;
    const hasPaymentMethod = dto.paymentMethod !== undefined;

    let splitAccountAmount: Prisma.Decimal | null = null;
    let splitCreditCardAmount: Prisma.Decimal | null = null;

    if (hasSplitPayment) {
      splitAccountAmount = new Prisma.Decimal(dto.accountAmount ?? 0);
      splitCreditCardAmount = new Prisma.Decimal(dto.creditCardAmount ?? 0);

      if (
        !splitAccountAmount.isFinite() ||
        !splitCreditCardAmount.isFinite() ||
        splitAccountAmount.isNegative() ||
        splitCreditCardAmount.isNegative()
      ) {
        throw new BadRequestException(
          'Os valores dos pagamentos devem ser números válidos e não negativos.',
        );
      }

      if (dto.paymentMethod === FinancialPaymentMethod.CREDIT_CARD) {
        throw new BadRequestException(
          'No pagamento dividido, informe a forma de pagamento da conta e os dados do cartão separadamente.',
        );
      }

      if (splitAccountAmount.gt(0)) {
        if (!dto.accountId || !dto.paymentMethod) {
          throw new BadRequestException(
            'Para a parte paga pela conta, informe a conta e a forma de pagamento.',
          );
        }
      } else if (hasAccount || hasPaymentMethod) {
        throw new BadRequestException(
          'Não informe conta ou forma de pagamento quando o valor pago pela conta for zero.',
        );
      }

      if (splitCreditCardAmount.gt(0)) {
        if (!dto.creditCardId) {
          throw new BadRequestException(
            'Selecione o cartão para a parte paga no crédito.',
          );
        }

        if (
          dto.installmentCount !== undefined &&
          (!Number.isInteger(dto.installmentCount) ||
            dto.installmentCount < 1 ||
            dto.installmentCount > 48)
        ) {
          throw new BadRequestException(
            'Informe uma quantidade de parcelas entre 1 e 48.',
          );
        }
      } else if (dto.creditCardId || dto.installmentCount !== undefined) {
        throw new BadRequestException(
          'Não informe dados do cartão quando o valor pago no crédito for zero.',
        );
      }
    } else if (isCreditCardPayment) {
      if (!dto.creditCardId) {
        throw new BadRequestException('Selecione o cartão de crédito.');
      }

      if (hasAccount) {
        throw new BadRequestException(
          'Não informe uma conta de saída ao pagar com cartão de crédito.',
        );
      }

      if (
        dto.installmentCount !== undefined &&
        (!Number.isInteger(dto.installmentCount) ||
          dto.installmentCount < 1 ||
          dto.installmentCount > 48)
      ) {
        throw new BadRequestException(
          'Informe uma quantidade de parcelas entre 1 e 48.',
        );
      }
    } else {
      if (dto.creditCardId || dto.installmentCount !== undefined) {
        throw new BadRequestException(
          'Os dados do cartão só podem ser informados em pagamentos no crédito.',
        );
      }

      if (hasAccount !== hasPaymentMethod) {
        throw new BadRequestException(
          'Para pagar a operação no cadastro, informe a conta e a forma de pagamento.',
        );
      }
    }

    const hasMaintenanceItems = Boolean(dto.maintenanceItems?.length);

    if (
      dto.maintenanceItems !== undefined &&
      dto.type !== VehicleOperationType.MAINTENANCE
    ) {
      throw new BadRequestException(
        'Os serviços e peças só podem ser informados em operações de manutenção.',
      );
    }

    // Evita manter dois valores concorrentes: quando há serviços detalhados,
    // custos e previsões devem ser informados nos próprios itens.
    if (
      hasMaintenanceItems &&
      (dto.partsCost !== undefined ||
        dto.laborCost !== undefined ||
        dto.nextMaintenanceDate !== undefined ||
        dto.nextMaintenanceOdometer !== undefined)
    ) {
      throw new BadRequestException(
        'Informe custos e previsões nos serviços de manutenção, sem repetir os campos legados da operação.',
      );
    }

    const maintenanceTotals = hasMaintenanceItems
      ? this.resolveMaintenanceTotals(dto.maintenanceItems!)
      : null;

    const amount = this.resolveAmount(dto);

    // Se o cliente enviar o total explicitamente, ele precisa corresponder
    // ao detalhamento. Assim evitamos divergência entre a manutenção e o financeiro.
    if (
      maintenanceTotals &&
      dto.amount !== undefined &&
      amount &&
      !amount.equals(maintenanceTotals.total)
    ) {
      throw new BadRequestException(
        'O valor informado deve corresponder à soma da mão de obra e das peças dos serviços de manutenção.',
      );
    }

    if (hasSplitPayment) {
      if (!amount || amount.lessThanOrEqualTo(0)) {
        throw new BadRequestException(
          'Informe um valor total maior que zero para o pagamento dividido.',
        );
      }

      const splitTotal = splitAccountAmount!.add(splitCreditCardAmount!);

      if (!splitTotal.equals(amount)) {
        throw new BadRequestException(
          'A soma dos pagamentos pela conta e pelo cartão deve ser igual ao valor total da operação.',
        );
      }
    }

    const accountPaymentAmount = hasSplitPayment ? splitAccountAmount! : amount;
    const creditCardPaymentAmount = hasSplitPayment
      ? splitCreditCardAmount!
      : amount;
    const hasImmediatePayment = hasSplitPayment
      ? splitAccountAmount!.gt(0)
      : hasAccount && hasPaymentMethod && !isCreditCardPayment;
    const hasCardPayment = hasSplitPayment
      ? splitCreditCardAmount!.gt(0)
      : isCreditCardPayment;

    if (isCreditCardPayment && (!amount || amount.lessThanOrEqualTo(0))) {
      throw new BadRequestException(
        'Informe um valor maior que zero para pagar a operação com cartão de crédito.',
      );
    }

    if (amount && amount.lessThanOrEqualTo(0)) {
      throw new BadRequestException(
        'O valor da operação deve ser maior que zero.',
      );
    }

    if (dto.type === 'FUELING' && !dto.liters && !dto.amount) {
      throw new BadRequestException(
        'Informe os litros abastecidos ou o valor total.',
      );
    }

    if (
      dto.type === 'MAINTENANCE' &&
      !dto.maintenanceType &&
      !hasMaintenanceItems
    ) {
      throw new BadRequestException('Informe a categoria da manutenção.');
    }

    if (dto.type === 'EXPENSE' && !dto.expenseCategory) {
      throw new BadRequestException('Informe a categoria da despesa.');
    }

    // O vínculo preventivo é permitido exclusivamente em operações de manutenção.
    // Essa validação antecede a transação porque não depende de leitura ou escrita no banco.
    if (
      dto.maintenancePlanId &&
      dto.type !== VehicleOperationType.MAINTENANCE
    ) {
      throw new BadRequestException(
        'Um planejamento preventivo só pode ser vinculado a uma manutenção.',
      );
    }

    if (
      dto.createMaintenancePlan === true &&
      dto.type !== VehicleOperationType.MAINTENANCE
    ) {
      throw new BadRequestException(
        'Um planejamento preventivo só pode ser criado em uma manutenção.',
      );
    }

    return runSerializableTransaction(
      this.prisma,
      async (tx) => {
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

          const compatibleFuelTypes: Record<
            VehicleFuelType,
            VehicleFuelType[]
          > = {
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

        if (dto.maintenancePlanId) {
          const plan = await tx.vehicleMaintenancePlan.findFirst({
            where: {
              id: dto.maintenancePlanId,
              tenantId,
              vehicleId: vehicle.id,
              active: true,
            },
            select: { id: true },
          });

          if (!plan) {
            throw new NotFoundException(
              'Planejamento não encontrado, inativo ou pertencente a outro veículo.',
            );
          }
        }

        // Registros retroativos são permitidos; o odômetro atual só avança quando
        // a nova leitura supera o maior valor já registrado no cadastro do veículo.
        let transactionId: string | null = null;
        let creditCardPurchaseId: string | null = null;
        let financialStatus: VehicleFinancialStatus = amount
          ? hasImmediatePayment || hasCardPayment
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
                { domains: { some: { domain: 'VEHICLES' } } },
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
        } else if (dto.categoryId || dto.subCategoryId || hasImmediatePayment) {
          throw new BadRequestException(
            'Informe um valor para classificar ou lançar financeiramente a operação.',
          );
        }

        if (hasImmediatePayment && accountPaymentAmount && category) {
          // O serviço compartilhado centraliza os efeitos financeiros.
          // A transação Prisma recebida mantém o lançamento atômico à operação do veículo.
          const transaction = await this.financialTransaction.execute(tx, {
            tenantId,
            userId,
            accountId: dto.accountId!,
            categoryId: category.id,
            subCategoryId: dto.subCategoryId,
            title: dto.title,
            amount: accountPaymentAmount,
            type: TransactionType.EXPENSE,
            paymentMethod: dto.paymentMethod!,
            date: new Date(dto.date),
            description: dto.description,
            ledgerDescription: dto.title,
          });

          transactionId = transaction.id;
          financialStatus = VehicleFinancialStatus.PAID;
        }

        // Registra a compra e suas parcelas no módulo de Cartões, usando a mesma transação da operação do veículo.
        // Assim, uma falha na fatura também desfaz o registro do veículo.
        if (hasCardPayment && creditCardPaymentAmount && category) {
          const createCreditCardPurchase = this.createCreditCardPurchase;

          if (!createCreditCardPurchase) {
            throw new BadRequestException(
              'A integração com o módulo de cartões não está disponível.',
            );
          }

          // Diagnóstico temporário: identifica a data recebida antes do cálculo da fatura.
          console.info('[VEHICLE_OPERATION_DATE_DIAGNOSTIC]', {
            receivedDate: dto.date,
            parsedDate: new Date(dto.date).toISOString(),
            serverDate: new Date().toISOString(),
            serverUtcDay: new Date().toISOString().slice(0, 10),
          });

          const purchase = await createCreditCardPurchase.execute(
            {
              tenantId,
              userId,
              creditCardId: dto.creditCardId!,
              categoryId: category.id,
              title: dto.title,
              totalAmount: creditCardPaymentAmount.toFixed(2),
              purchaseDate: dto.date,
              installmentCount: dto.installmentCount ?? 1,
              description:
                [
                  dto.description,
                  dto.workshop ? `Oficina: ${dto.workshop}` : undefined,
                ]
                  .filter(Boolean)
                  .join(' | ') || undefined,
            },
            undefined,
            tx,
          );

          creditCardPurchaseId = purchase.id;
        }

        // Só cria um planejamento sem vínculo existente quando o usuário confirma
        // explicitamente essa intenção no formulário; a criação permanece transacional.
        const maintenancePlanId =
          dto.maintenancePlanId ??
          (dto.createMaintenancePlan === true
            ? (
                await tx.vehicleMaintenancePlan.create({
                  data: {
                    tenantId,
                    vehicleId: vehicle.id,
                    title: dto.title.trim(),
                    maintenanceType:
                      dto.maintenanceType ??
                      (dto.maintenanceItems?.length === 1
                        ? dto.maintenanceItems[0].maintenanceType
                        : null),
                    description: dto.description,
                    intervalKm: null,
                    intervalMonths: null,
                    lastPerformedAt: new Date(dto.date),
                    lastPerformedOdometer:
                      dto.odometer ?? vehicle.currentOdometer,
                  },
                  select: { id: true },
                })
              ).id
            : null);

        const operation = await tx.vehicleOperation.create({
          data: {
            tenantId,
            userId,
            vehicleId: vehicle.id,
            maintenancePlanId,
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
            liters: dto.liters ? new Prisma.Decimal(dto.liters) : null,
            pricePerLiter: this.resolvePricePerLiter(dto),
            fullTank: dto.fullTank,
            station: dto.station,
            // Mantém os campos legados preenchidos quando há um único serviço.
            // O detalhamento completo permanece nos registros de manutenção.
            maintenanceType:
              dto.maintenanceType ??
              (dto.maintenanceItems?.length === 1
                ? dto.maintenanceItems[0].maintenanceType
                : null),
            workshop: dto.workshop,
            partsCost: maintenanceTotals?.partsCost ?? dto.partsCost,
            laborCost: maintenanceTotals?.laborCost ?? dto.laborCost,
            nextMaintenanceDate: dto.nextMaintenanceDate
              ? new Date(dto.nextMaintenanceDate)
              : dto.maintenanceItems?.length === 1 &&
                  dto.maintenanceItems[0].nextMaintenanceDate
                ? new Date(dto.maintenanceItems[0].nextMaintenanceDate)
                : null,
            nextMaintenanceOdometer:
              dto.nextMaintenanceOdometer ??
              (dto.maintenanceItems?.length === 1
                ? dto.maintenanceItems[0].nextMaintenanceOdometer
                : undefined),
            warrantyUntil: dto.warrantyUntil
              ? new Date(dto.warrantyUntil)
              : null,
            expenseCategory: dto.expenseCategory,
            transactionId,
            // A gravação aninhada mantém operação, serviços e peças atômicos.
            // Se qualquer etapa financeira falhar, toda a transação é desfeita.
            maintenanceItems: dto.maintenanceItems?.length
              ? {
                  create: dto.maintenanceItems.map((item) => ({
                    tenant: {
                      connect: { id: tenantId },
                    },
                    maintenanceType: item.maintenanceType,
                    title: item.title,
                    description: item.description,
                    laborCost: new Prisma.Decimal(item.laborCost ?? 0),
                    nextMaintenanceDate: item.nextMaintenanceDate
                      ? new Date(item.nextMaintenanceDate)
                      : null,
                    nextMaintenanceOdometer: item.nextMaintenanceOdometer,
                    laborWarrantyUntil: item.laborWarrantyUntil
                      ? new Date(item.laborWarrantyUntil)
                      : null,
                    laborWarrantyUntilOdometer: item.laborWarrantyUntilOdometer,
                    laborWarrantyTerms: item.laborWarrantyTerms,
                    parts: item.parts?.length
                      ? {
                          create: item.parts.map((part) => ({
                            tenant: {
                              connect: { id: tenantId },
                            },
                            name: part.name,
                            manufacturer: part.manufacturer,
                            partNumber: part.partNumber,
                            supplier: part.supplier,
                            quantity: new Prisma.Decimal(part.quantity ?? 1),
                            unitCost: new Prisma.Decimal(part.unitCost ?? 0),
                            warrantyUntil: part.warrantyUntil
                              ? new Date(part.warrantyUntil)
                              : null,
                            warrantyUntilOdometer: part.warrantyUntilOdometer,
                            warrantyTerms: part.warrantyTerms,
                            notes: part.notes,
                          })),
                        }
                      : undefined,
                  })),
                }
              : undefined,
          },
        });

        // O plano só avança quando a manutenção foi efetivamente concluída.
        // Operações agendadas ou em andamento permanecem vinculadas, mas não reiniciam os intervalos.
        if (
          dto.maintenancePlanId &&
          operation.status === VehicleOperationStatus.COMPLETED
        ) {
          await tx.vehicleMaintenancePlan.updateMany({
            where: {
              id: dto.maintenancePlanId,
              tenantId,
              vehicleId: vehicle.id,
              active: true,
            },
            data: {
              lastPerformedAt: new Date(dto.date),
              lastPerformedOdometer: dto.odometer ?? vehicle.currentOdometer,
            },
          });
        }

        // Uma operação não paga gera um compromisso no módulo financeiro.
        // A conta fica nula porque será escolhida pelo usuário na liquidação;
        // nenhum lançamento contábil ou alteração de saldo ocorre neste momento.
        if (amount && !hasImmediatePayment && !hasCardPayment && category) {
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
      },
      'Não foi possível registrar a operação do veículo devido a um conflito financeiro.',
    );
  }

  /** Calcula o total a partir dos dados do abastecimento ou da manutenção, quando necessário. */
  private resolveAmount(dto: CreateVehicleOperationDto): Prisma.Decimal | null {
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

    if (dto.type === 'MAINTENANCE' && dto.maintenanceItems?.length) {
      return this.resolveMaintenanceTotals(dto.maintenanceItems).total;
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

  /**
   * Consolida os custos dos serviços.
   * Cada linha de peça é arredondada para centavos antes da soma,
   * conforme a precisão monetária do valor unitário persistido.
   */
  private resolveMaintenanceTotals(
    items: NonNullable<CreateVehicleOperationDto['maintenanceItems']>,
  ): {
    partsCost: Prisma.Decimal;
    laborCost: Prisma.Decimal;
    total: Prisma.Decimal;
  } {
    let partsCost = new Prisma.Decimal(0);
    let laborCost = new Prisma.Decimal(0);

    for (const item of items) {
      laborCost = laborCost.add(item.laborCost ?? 0);

      for (const part of item.parts ?? []) {
        const lineCost = new Prisma.Decimal(part.quantity ?? 1)
          .mul(new Prisma.Decimal(part.unitCost ?? 0))
          .toDecimalPlaces(2);

        partsCost = partsCost.add(lineCost);
      }
    }

    return {
      partsCost,
      laborCost,
      total: partsCost.add(laborCost),
    };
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
