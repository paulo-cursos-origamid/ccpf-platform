import { Injectable } from '@nestjs/common';
import {
  VehicleFinancialStatus,
  VehicleFuelType,
  VehicleOperationStatus,
  VehicleOperationType,
} from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';

/**
 * Consolida os indicadores operacionais e financeiros dos veículos.
 *
 * Os valores financeiros consideram somente operações pagas. Dessa forma,
 * operações pendentes ou estornadas não contaminam os totais de despesas.
 */
@Injectable()
export class GetVehiclesDashboardUseCase {
  constructor(private readonly prisma: PrismaService) {}

  /** Retorna os indicadores do Espaço ativo e os últimos doze meses de histórico. */
  async execute(input: { tenantId: string }) {
    // O período mensal segue o calendário de São Paulo, assim como os demais
    // indicadores financeiros do CCPF. A meia-noite local corresponde a 03:00 UTC.
    const localDateParts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
    }).formatToParts(new Date());

    const year = Number(
      localDateParts.find((part) => part.type === 'year')?.value,
    );
    const month = Number(
      localDateParts.find((part) => part.type === 'month')?.value,
    );

    const currentMonth = new Date(Date.UTC(year, month - 1, 1, 3));
    const firstMonth = new Date(Date.UTC(year, month - 12, 1, 3));
    const nextMonth = new Date(Date.UTC(year, month, 1, 3));

    // Datas próximas da meia-noite UTC podem pertencer a outro mês em São Paulo.
    const getMonthKey = (date: Date): string => {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
      }).formatToParts(date);

      const localYear = parts.find((part) => part.type === 'year')?.value;
      const localMonth = parts.find((part) => part.type === 'month')?.value;

      if (!localYear || !localMonth) {
        throw new Error('Não foi possível determinar o mês no calendário de São Paulo.');
      }
      return `${localYear}-${localMonth}`;
    };

    // Todas as consultas respeitam o tenant para impedir cruzamento de dados entre Espaços.
    const [
      activeVehicles,
      totalVehicles,
      vehicles,
      operations,
      recentOperations,
      fuelingHistory,
    ] = await Promise.all([
        this.prisma.vehicle.count({
          where: {
            tenantId: input.tenantId,
            active: true,
            deletedAt: null,
          },
        }),
        this.prisma.vehicle.count({
          where: {
            tenantId: input.tenantId,
            deletedAt: null,
          },
        }),
        // A leitura atual do hodômetro permite calcular quanto falta para a próxima previsão.
        this.prisma.vehicle.findMany({
          where: {
            tenantId: input.tenantId,
            active: true,
            deletedAt: null,
          },
          select: {
            id: true,
            name: true,
            plate: true,
            currentOdometer: true,
            tankCapacity: true,
          },
          orderBy: { name: 'asc' },
        }),
        this.prisma.vehicleOperation.findMany({
          where: {
            tenantId: input.tenantId,
            deletedAt: null,
            date: { gte: firstMonth, lt: nextMonth },
            status: { not: VehicleOperationStatus.CANCELED },
          },
          select: {
            id: true,
            vehicleId: true,
            type: true,
            fuelType: true,
            status: true,
            financialStatus: true,
            date: true,
            title: true,
            amount: true,
            liters: true,
            odometer: true,
            fullTank: true,
          },
          orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
        }),
        this.prisma.vehicleOperation.findMany({
          where: {
            tenantId: input.tenantId,
            deletedAt: null,
            status: { not: VehicleOperationStatus.CANCELED },
          },
          include: {
            vehicle: {
              select: { id: true, name: true, plate: true },
            },
          },
          orderBy: { date: 'desc' },
          take: 8,
        }),
        // O consumo precisa do histórico completo, não apenas dos últimos doze meses.
        this.prisma.vehicleOperation.findMany({
          where: {
            tenantId: input.tenantId,
            deletedAt: null,
            type: VehicleOperationType.FUELING,
            date: { lt: nextMonth },
            status: { not: VehicleOperationStatus.CANCELED },
            odometer: { not: null },
            liters: { not: null },
          },
          select: {
            vehicleId: true,
            odometer: true,
            liters: true,
            amount: true,
            date: true,
            fullTank: true,
          },
          orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
        }),
      ]);

    const monthKey = getMonthKey(currentMonth);
    const monthlyOperations = operations.filter(
      (operation) =>
        operation.date >= currentMonth && operation.date < nextMonth,
    );

    // Inicializa os doze meses para que meses sem movimentação apareçam com valor zero.
    const monthlyTotals = new Map<
      string,
      { total: number; fueling: number; maintenance: number; other: number }
    >();

    for (let index = 0; index < 12; index++) {
      const month = new Date(
        Date.UTC(
          firstMonth.getUTCFullYear(),
          firstMonth.getUTCMonth() + index,
          1,
        ),
      );

      monthlyTotals.set(getMonthKey(month), {
        total: 0,
        fueling: 0,
        maintenance: 0,
        other: 0,
      });
    }

    let monthlyPaidTotal = 0;
    let monthlyFuelingTotal = 0;
    let monthlyMaintenanceTotal = 0;
    let monthlyOtherTotal = 0;
    let pendingAmount = 0;
    let monthlyPaidOperationCount = 0;
    const fuelByType = new Map<
      VehicleFuelType,
      { amount: number; liters: number }
    >();

    for (const operation of operations) {
      const amount = Number(operation.amount ?? 0);
      const key = getMonthKey(operation.date);
      const month = monthlyTotals.get(key);

      // Apenas operações pagas representam despesas realizadas no financeiro.
      if (operation.financialStatus === VehicleFinancialStatus.PAID) {
        if (month) {
          month.total += amount;

          if (operation.type === VehicleOperationType.FUELING) {
            month.fueling += amount;
          } else if (operation.type === VehicleOperationType.MAINTENANCE) {
            month.maintenance += amount;
          } else {
            month.other += amount;
          }
        }

        if (operation.date >= currentMonth && operation.date < nextMonth) {
          monthlyPaidTotal += amount;
          monthlyPaidOperationCount++;

          if (operation.type === VehicleOperationType.FUELING) {
            monthlyFuelingTotal += amount;
          } else if (operation.type === VehicleOperationType.MAINTENANCE) {
            monthlyMaintenanceTotal += amount;
          } else {
            monthlyOtherTotal += amount;
          }

          // O gráfico representa despesas efetivamente pagas no mês selecionado.
          if (
            operation.type === VehicleOperationType.FUELING &&
            operation.fuelType
          ) {
            const current = fuelByType.get(operation.fuelType) ?? {
              amount: 0,
              liters: 0,
            };
            current.amount += amount;
            current.liters += Number(operation.liters ?? 0);
            fuelByType.set(operation.fuelType, current);
          }
        }
      } else if (
        operation.financialStatus === VehicleFinancialStatus.PENDING &&
        operation.date >= currentMonth &&
        operation.date < nextMonth
      ) {
        pendingAmount += amount;
      }
    }

    const monthlyExpenses = [...monthlyTotals.entries()].map(
      ([referenceMonth, totals]) => ({
        referenceMonth,
        totalAmount: totals.total.toFixed(2),
        fuelingAmount: totals.fueling.toFixed(2),
        maintenanceAmount: totals.maintenance.toFixed(2),
        otherAmount: totals.other.toFixed(2),
      }),
    );

    // Cada ciclo começa em um tanque cheio e termina no próximo tanque cheio.
    // Os litros do abastecimento que encerra o ciclo entram na medição; os litros
    // do tanque cheio inicial servem apenas como referência para a previsão seguinte.
    type FuelingEntry = {
      odometer: number;
      liters: number;
      amount: number;
      fullTank: boolean;
      date: Date;
    };

    type FuelingCycle = {
      startDate: Date;
      endDate: Date;
      startOdometer: number;
      endOdometer: number;
      distanceKm: number;
      liters: number;
      totalAmount: number;
      consumptionKmPerLiter: number;
      costPerKm: number | null;
    };

    const fuelingByVehicle = new Map<string, FuelingEntry[]>();

    for (const operation of fuelingHistory) {
      if (operation.odometer === null || operation.liters === null) continue;

      const liters = Number(operation.liters);
      if (!Number.isFinite(liters) || liters <= 0) continue;

      const entries = fuelingByVehicle.get(operation.vehicleId) ?? [];
      entries.push({
        odometer: operation.odometer,
        liters,
        amount: Number(operation.amount ?? 0),
        fullTank: operation.fullTank ?? false,
        date: operation.date,
      });
      fuelingByVehicle.set(operation.vehicleId, entries);
    }

    let totalConsumptionDistance = 0;
    let totalConsumptionLiters = 0;

    const fuelConsumption = vehicles.map((vehicle) => {
      const entries = fuelingByVehicle.get(vehicle.id) ?? [];
      const completedCycles: FuelingCycle[] = [];

      let previousFullTank: FuelingEntry | null = null;
      let litersSincePreviousFullTank = 0;
      let amountSincePreviousFullTank = 0;

      for (const entry of entries) {
        // Abastecimentos parciais anteriores ao primeiro tanque cheio não permitem
        // determinar o início do ciclo e, por isso, não entram no consumo medido.
        if (!previousFullTank) {
          if (entry.fullTank) previousFullTank = entry;
          continue;
        }

        litersSincePreviousFullTank += entry.liters;
        amountSincePreviousFullTank += entry.amount;

        if (!entry.fullTank) continue;

        const distance = entry.odometer - previousFullTank.odometer;

        // Uma leitura retroativa ou repetida não gera consumo negativo.
        // O novo tanque cheio ainda passa a ser a referência do ciclo seguinte.
        if (distance > 0 && litersSincePreviousFullTank > 0) {
          const consumption = distance / litersSincePreviousFullTank;

          completedCycles.push({
            startDate: previousFullTank.date,
            endDate: entry.date,
            startOdometer: previousFullTank.odometer,
            endOdometer: entry.odometer,
            distanceKm: distance,
            liters: litersSincePreviousFullTank,
            totalAmount: amountSincePreviousFullTank,
            consumptionKmPerLiter: consumption,
            costPerKm:
              amountSincePreviousFullTank > 0
                ? amountSincePreviousFullTank / distance
                : null,
          });

          totalConsumptionDistance += distance;
          totalConsumptionLiters += litersSincePreviousFullTank;
        }

        previousFullTank = entry;
        litersSincePreviousFullTank = 0;
        amountSincePreviousFullTank = 0;
      }

      const lastCycle = completedCycles.length
        ? completedCycles[completedCycles.length - 1]
        : null;
      const referenceCycles = completedCycles.slice(-3);
      const referenceDistance = referenceCycles.reduce(
        (total, cycle) => total + cycle.distanceKm,
        0,
      );
      const referenceLiters = referenceCycles.reduce(
        (total, cycle) => total + cycle.liters,
        0,
      );

      // A média ponderada dos últimos três ciclos suaviza variações pontuais.
      const averageConsumption =
        referenceLiters > 0 ? referenceDistance / referenceLiters : null;

      // Para prever o próximo abastecimento usamos primeiro o último ciclo real.
      // A média dos três ciclos é uma alternativa caso o histórico ainda seja curto.
      const projectionConsumption =
        lastCycle?.consumptionKmPerLiter ?? averageConsumption;

      const currentOdometer = Math.max(
        vehicle.currentOdometer,
        previousFullTank?.odometer ?? 0,
      );

      const distanceSinceLastFullTank = previousFullTank
        ? Math.max(0, currentOdometer - previousFullTank.odometer)
        : null;

      // O último ciclo completo fornece a autonomia-base observada entre tanques cheios.
      // Abastecimentos parciais posteriores acrescentam autonomia sem tratar os litros
      // usados para completar o último tanque como se fossem sua capacidade total.
      const estimatedBaseCycleDistanceKm = lastCycle?.distanceKm ?? null;

      const estimatedPartialRangeKm =
        projectionConsumption !== null
          ? litersSincePreviousFullTank * projectionConsumption
          : null;

      const estimatedRangeKm =
        estimatedBaseCycleDistanceKm !== null && estimatedPartialRangeKm !== null
          ? estimatedBaseCycleDistanceKm + estimatedPartialRangeKm
          : null;

      const estimatedNextFullTankOdometer =
        estimatedRangeKm !== null && previousFullTank
          ? Math.round(previousFullTank.odometer + estimatedRangeKm)
          : null;

      const remainingKm =
        estimatedNextFullTankOdometer !== null
          ? Math.max(0, estimatedNextFullTankOdometer - currentOdometer)
          : null;

      return {
        vehicleId: vehicle.id,
        vehicleName: vehicle.name,
        plate: vehicle.plate,
        tankCapacityLiters:
          vehicle.tankCapacity == null ? null : Number(vehicle.tankCapacity),
        // Autonomia teórica de um tanque cheio; não representa o combustível disponível.
        theoreticalFullTankRangeKm:
          vehicle.tankCapacity != null && projectionConsumption !== null
            ? Number((Number(vehicle.tankCapacity) * projectionConsumption).toFixed(2))
            : null,
        currentOdometer,
        lastFullTankDate: previousFullTank?.date.toISOString() ?? null,
        lastFullTankOdometer: previousFullTank?.odometer ?? null,
        lastFullTankLiters: previousFullTank?.liters ?? null,
        distanceSinceLastFullTank,
        partialLitersSinceLastFullTank: previousFullTank
          ? litersSincePreviousFullTank
          : null,
        estimatedBaseCycleDistanceKm,
        lastCycleDistanceKm: lastCycle?.distanceKm ?? null,
        lastCycleLiters: lastCycle?.liters ?? null,
        lastCycleConsumptionKmPerLiter:
          lastCycle?.consumptionKmPerLiter ?? null,
        averageConsumptionKmPerLiter: averageConsumption,
        projectionConsumptionKmPerLiter: projectionConsumption,
        estimatedRangeKm,
        estimatedNextFullTankOdometer,
        remainingKm,
        completedCyclesCount: completedCycles.length,
        recentCycles: completedCycles.slice(-5).reverse().map((cycle) => ({
          startDate: cycle.startDate.toISOString(),
          endDate: cycle.endDate.toISOString(),
          startOdometer: cycle.startOdometer,
          endOdometer: cycle.endOdometer,
          distanceKm: cycle.distanceKm,
          liters: cycle.liters,
          totalAmount: cycle.totalAmount.toFixed(2),
          consumptionKmPerLiter: cycle.consumptionKmPerLiter,
          costPerKm: cycle.costPerKm?.toFixed(2) ?? null,
        })),
      };
    });

    // Mantém o indicador geral existente como média ponderada dos ciclos válidos.
    const averageConsumption =
      totalConsumptionLiters > 0
        ? totalConsumptionDistance / totalConsumptionLiters
        : null;

    const monthlyLiters = monthlyOperations.reduce(
      (total, operation) =>
        operation.type === VehicleOperationType.FUELING
          ? total + Number(operation.liters ?? 0)
          : total,
      0,
    );

    return {
      referenceMonth: monthKey,
      summary: {
        activeVehicles,
        totalVehicles,
        monthlyPaidTotal: monthlyPaidTotal.toFixed(2),
        monthlyFuelingTotal: monthlyFuelingTotal.toFixed(2),
        monthlyMaintenanceTotal: monthlyMaintenanceTotal.toFixed(2),
        monthlyOtherTotal: monthlyOtherTotal.toFixed(2),
        monthlyPendingAmount: pendingAmount.toFixed(2),
        monthlyPaidOperationCount,
        monthlyFuelingLiters: monthlyLiters.toFixed(2),
        averageConsumption: averageConsumption?.toFixed(2) ?? null,
      },
      monthlyExpenses,
      fuelByType: [...fuelByType.entries()].map(([fuelType, totals]) => ({
        fuelType,
        amount: totals.amount.toFixed(2),
        liters: totals.liters.toFixed(2),
      })),
      fuelConsumption,
      recentOperations: recentOperations.map((operation) => ({
        id: operation.id,
        vehicle: operation.vehicle,
        type: operation.type,
        status: operation.status,
        financialStatus: operation.financialStatus,
        date: operation.date,
        title: operation.title,
        amount: operation.amount?.toString() ?? null,
      })),
    };
  }
}
