import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateVehicleMaintenancePlanDto } from '../../presentation/dto/create-vehicle-maintenance-plan.dto';
import { UpdateVehicleMaintenancePlanDto } from '../../presentation/dto/update-vehicle-maintenance-plan.dto';

type PlanStatus = 'ON_TRACK' | 'UPCOMING' | 'OVERDUE';

/**
 * Administra os planos preventivos e calcula os vencimentos usando
 * o odômetro atual do veículo e a última execução informada.
 *
 * Quando os dois intervalos existem, qualquer limite atingido vence o plano.
 * Os alertas são derivados na leitura e nunca persistidos como dados paralelos.
 */
@Injectable()
export class ManageVehicleMaintenancePlansUseCase {
  constructor(private readonly prisma: PrismaService) {}

  private validateIntervals(intervalKm?: number | null, intervalMonths?: number | null) {
    if (intervalKm == null && intervalMonths == null) {
      throw new BadRequestException(
        'Informe um intervalo por quilometragem, por meses ou ambos.',
      );
    }

    if (
      (intervalKm != null && (!Number.isInteger(intervalKm) || intervalKm < 1)) ||
      (intervalMonths != null &&
        (!Number.isInteger(intervalMonths) || intervalMonths < 1))
    ) {
      throw new BadRequestException('Os intervalos devem ser números inteiros maiores que zero.');
    }
  }

  /** Soma meses preservando o último dia válido em meses mais curtos. */
  private addMonths(date: Date, months: number): Date {
    const result = new Date(date);
    const day = result.getDate();
    result.setDate(1);
    result.setMonth(result.getMonth() + months);
    const lastDay = new Date(
      result.getFullYear(),
      result.getMonth() + 1,
      0,
    ).getDate();
    result.setDate(Math.min(day, lastDay));
    return result;
  }

  /** Deriva vencimentos e situação sem armazenar um alerta sujeito a ficar obsoleto. */
  private present(plan: any) {
    const now = new Date();
    const nextDueDate =
      plan.intervalMonths == null
        ? null
        : this.addMonths(plan.lastPerformedAt, plan.intervalMonths);
    const nextDueOdometer =
      plan.intervalKm == null
        ? null
        : plan.lastPerformedOdometer + plan.intervalKm;
    const remainingKm =
      nextDueOdometer == null
        ? null
        : nextDueOdometer - plan.vehicle.currentOdometer;
    const daysRemaining =
      nextDueDate == null
        ? null
        : Math.ceil(
            (nextDueDate.getTime() - now.getTime()) / 86400000,
          );

    const overdue =
      (remainingKm != null && remainingKm <= 0) ||
      (nextDueDate != null && nextDueDate.getTime() <= now.getTime());

    const upcoming =
      (remainingKm != null &&
        remainingKm <= Math.max(500, Math.round((plan.intervalKm ?? 0) * 0.1))) ||
      (daysRemaining != null && daysRemaining <= 30);

    const status: PlanStatus = overdue
      ? 'OVERDUE'
      : upcoming
        ? 'UPCOMING'
        : 'ON_TRACK';

    return {
      ...plan,
      nextDueDate,
      nextDueOdometer,
      remainingKm,
      daysRemaining,
      status,
    };
  }

  async create(tenantId: string, dto: CreateVehicleMaintenancePlanDto) {
    this.validateIntervals(dto.intervalKm, dto.intervalMonths);

    const title = dto.title.trim();
    if (!title) {
      throw new BadRequestException('Informe o nome do planejamento.');
    }

    const vehicle = await this.prisma.vehicle.findFirst({
      where: {
        id: dto.vehicleId,
        tenantId,
        deletedAt: null,
        active: true,
      },
      select: { id: true, currentOdometer: true },
    });

    if (!vehicle) {
      throw new NotFoundException('Veículo não encontrado ou inativo neste Espaço.');
    }

    const plan = await this.prisma.vehicleMaintenancePlan.create({
      data: {
        tenantId,
        vehicleId: vehicle.id,
        title,
        maintenanceType: dto.maintenanceType,
        description: dto.description,
        intervalKm: dto.intervalKm,
        intervalMonths: dto.intervalMonths,
        // Sem histórico informado, a contagem começa na criação do plano e no odômetro atual.
        lastPerformedAt: dto.lastPerformedAt
          ? new Date(dto.lastPerformedAt)
          : new Date(),
        lastPerformedOdometer:
          dto.lastPerformedOdometer ?? vehicle.currentOdometer,
      },
      include: { vehicle: { select: { currentOdometer: true } } },
    });

    return this.present(plan);
  }

  async list(tenantId: string, vehicleId?: string) {
    const plans = await this.prisma.vehicleMaintenancePlan.findMany({
      where: {
        tenantId,
        active: true,
        ...(vehicleId ? { vehicleId } : {}),
        vehicle: { deletedAt: null, active: true },
      },
      include: { vehicle: { select: { currentOdometer: true } } },
      orderBy: [{ vehicleId: 'asc' }, { title: 'asc' }],
    });

    return plans.map((plan) => this.present(plan));
  }

  async update(
    tenantId: string,
    id: string,
    dto: UpdateVehicleMaintenancePlanDto,
  ) {
    const existing = await this.prisma.vehicleMaintenancePlan.findFirst({
      where: { id, tenantId, active: true },
      include: { vehicle: { select: { id: true, currentOdometer: true } } },
    });

    if (!existing) {
      throw new NotFoundException('Planejamento não encontrado neste Espaço.');
    }

    const intervalKm = dto.intervalKm === undefined
      ? existing.intervalKm
      : dto.intervalKm;
    const intervalMonths = dto.intervalMonths === undefined
      ? existing.intervalMonths
      : dto.intervalMonths;

    this.validateIntervals(intervalKm, intervalMonths);

    const title = dto.title === undefined ? undefined : dto.title.trim();
    if (title !== undefined && !title) {
      throw new BadRequestException('O nome do planejamento não pode ficar vazio.');
    }

    const updated = await this.prisma.vehicleMaintenancePlan.update({
      where: { id_tenantId: { id, tenantId } },
      data: {
        title,
        maintenanceType: dto.maintenanceType,
        description: dto.description,
        intervalKm,
        intervalMonths,
        lastPerformedAt: dto.lastPerformedAt
          ? new Date(dto.lastPerformedAt)
          : undefined,
        lastPerformedOdometer: dto.lastPerformedOdometer,
      },
      include: { vehicle: { select: { currentOdometer: true } } },
    });

    return this.present(updated);
  }

  async archive(tenantId: string, id: string) {
    const result = await this.prisma.vehicleMaintenancePlan.updateMany({
      where: { id, tenantId, active: true },
      data: { active: false },
    });

    if (!result.count) {
      throw new NotFoundException('Planejamento não encontrado neste Espaço.');
    }

    return { id, active: false };
  }
}
