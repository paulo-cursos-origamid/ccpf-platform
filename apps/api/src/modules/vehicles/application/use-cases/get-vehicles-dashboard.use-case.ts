import { Injectable } from '@nestjs/common';
import {
  VehicleFinancialStatus,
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

    // Calcula o consumo por veículo entre abastecimentos consecutivos com tanque cheio.
    // O histórico completo permite calcular corretamente intervalos iniciados há mais de doze meses.
    const fuelingByVehicle = new Map<
      string,
      Array<{ odometer: number; liters: number; fullTank: boolean }>
    >();

    for (const operation of fuelingHistory) {
      if (operation.odometer === null || operation.liters === null) {
        continue;
      }

      const entries = fuelingByVehicle.get(operation.vehicleId) ?? [];
      entries.push({
        odometer: operation.odometer,
        liters: Number(operation.liters),
        fullTank: operation.fullTank ?? false,
      });
      fuelingByVehicle.set(operation.vehicleId, entries);
    }

    // A média ponderada representa a distância total dividida pelo combustível
    // consumido nos intervalos completos, evitando distorção entre intervalos.
    let totalConsumptionDistance = 0;
    let totalConsumptionLiters = 0;

    for (const entries of fuelingByVehicle.values()) {
      let previousFullTankOdometer: number | null = null;
      let litersSincePreviousFullTank = 0;

      for (const entry of entries) {
        litersSincePreviousFullTank += entry.liters;

        if (!entry.fullTank) continue;

        if (previousFullTankOdometer !== null) {
          const distance = entry.odometer - previousFullTankOdometer;

          if (distance > 0 && litersSincePreviousFullTank > 0) {
            totalConsumptionDistance += distance;
            totalConsumptionLiters += litersSincePreviousFullTank;
          }
        }

        previousFullTankOdometer = entry.odometer;
        litersSincePreviousFullTank = 0;
      }
    }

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
