import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateVehicleDto } from '../../presentation/dto/create-vehicle.dto';
import { UpdateVehicleDto } from '../../presentation/dto/update-vehicle.dto';

/**
 * Centraliza o cadastro, a consulta e a administração dos veículos.
 *
 * Todas as operações são limitadas ao Espaço informado pelo contexto da
 * requisição. O arquivamento é lógico e preserva o histórico operacional.
 */
@Injectable()
export class ManageVehiclesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  /** Normaliza a placa e aceita somente os sete caracteres dos padrões brasileiros. */
  private normalizePlate(plate: string): string {
    const normalized = plate.toUpperCase().replace(/[^A-Z0-9]/g, '');

    if (!/^[A-Z0-9]{7}$/.test(normalized)) {
      throw new BadRequestException(
        'Informe uma placa válida com sete caracteres alfanuméricos.',
      );
    }

    return normalized;
  }

  /** Garante que campos textuais obrigatórios não fiquem vazios após a normalização. */
  private normalizeRequiredText(value: string, field: string): string {
    const normalized = value.trim();

    if (!normalized) {
      throw new BadRequestException(`${field} não pode ficar vazio.`);
    }

    return normalized;
  }

  /** Converte a violação do índice único em conflito de domínio compreensível pela API. */
  private isUniqueConstraintError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }

  /** Cadastra um veículo exclusivamente no Espaço ativo da requisição. */
  async create(tenantId: string, dto: CreateVehicleDto) {
    const plate = this.normalizePlate(dto.plate);
    const name = this.normalizeRequiredText(dto.name, 'Nome');
    const brand = this.normalizeRequiredText(dto.brand, 'Marca');
    const model = this.normalizeRequiredText(dto.model, 'Modelo');

    const existing = await this.prisma.vehicle.findFirst({
      where: { tenantId, plate, deletedAt: null },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Já existe um veículo com esta placa neste Espaço.');
    }

    try {
      return await this.prisma.vehicle.create({
        data: {
          tenantId,
          name,
          plate,
          brand,
          model,
        version: dto.version,
        manufactureYear: dto.manufactureYear,
        modelYear: dto.modelYear,
        color: dto.color,
        type: dto.type,
        fuelType: dto.fuelType,
        transmission: dto.transmission,
        renavam: dto.renavam,
        chassis: dto.chassis,
        currentOdometer: dto.currentOdometer,
        tankCapacity:
          dto.tankCapacity == null
            ? null
            : new Prisma.Decimal(dto.tankCapacity),
        acquisitionValue:
          dto.acquisitionValue === undefined
            ? undefined
            : new Prisma.Decimal(dto.acquisitionValue),
        acquisitionDate: dto.acquisitionDate
          ? new Date(dto.acquisitionDate)
          : undefined,
        responsible: dto.responsible,
          notes: dto.notes,
        },
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException(
          'Já existe um veículo com esta placa neste Espaço.',
        );
      }

      throw error;
    }
  }

  /** Lista os veículos do Espaço, mantendo arquivados identificáveis no histórico. */
  async list(tenantId: string) {
    return this.prisma.vehicle.findMany({
      where: { tenantId, deletedAt: null },
      orderBy: [{ active: 'desc' }, { name: 'asc' }],
    });
  }

  /** Consulta um veículo sem permitir acesso a registros de outro Espaço. */
  async get(tenantId: string, id: string) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        operations: {
          where: { deletedAt: null },
          orderBy: { date: 'desc' },
          take: 10,
        },
      },
    });

    if (!vehicle) {
      throw new NotFoundException('Veículo não encontrado neste Espaço.');
    }

    return vehicle;
  }

  /** Atualiza os dados do veículo preservando seu vínculo com o Espaço. */
  async update(tenantId: string, id: string, dto: UpdateVehicleDto) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true },
    });

    if (!vehicle) {
      throw new NotFoundException('Veículo não encontrado neste Espaço.');
    }

    const plate =
      dto.plate === undefined ? undefined : this.normalizePlate(dto.plate);
    const name =
      dto.name === undefined
        ? undefined
        : this.normalizeRequiredText(dto.name, 'Nome');
    const brand =
      dto.brand === undefined
        ? undefined
        : this.normalizeRequiredText(dto.brand, 'Marca');
    const model =
      dto.model === undefined
        ? undefined
        : this.normalizeRequiredText(dto.model, 'Modelo');

    if (plate) {
      const duplicate = await this.prisma.vehicle.findFirst({
        where: {
          tenantId,
          plate,
          deletedAt: null,
          id: { not: id },
        },
        select: { id: true },
      });

      if (duplicate) {
        throw new ConflictException('Já existe outro veículo com esta placa neste Espaço.');
      }
    }

    // A própria escrita também valida o Espaço, evitando depender apenas da consulta anterior.
    let result;

    try {
      result = await this.prisma.vehicle.updateMany({
        where: { id, tenantId, deletedAt: null },
        data: {
          ...dto,
          plate,
          name,
          brand,
          model,
          // Campo omitido preserva o valor; null permite remover a capacidade cadastrada.
          tankCapacity:
            dto.tankCapacity === undefined
              ? undefined
              : dto.tankCapacity === null
                ? null
                : new Prisma.Decimal(dto.tankCapacity),
        acquisitionValue:
          dto.acquisitionValue === undefined
            ? undefined
            : new Prisma.Decimal(dto.acquisitionValue),
        acquisitionDate:
          dto.acquisitionDate === undefined
            ? undefined
            : dto.acquisitionDate
              ? new Date(dto.acquisitionDate)
              : null,
        },
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException(
          'Já existe outro veículo com esta placa neste Espaço.',
        );
      }

      throw error;
    }

    if (result.count === 0) {
      throw new NotFoundException('Veículo não encontrado neste Espaço.');
    }

    return this.get(tenantId, id);
  }

  /** Arquiva o veículo sem apagar operações ou histórico financeiro associados. */
  async archive(tenantId: string, id: string) {
    const result = await this.prisma.vehicle.updateMany({
      where: { id, tenantId, deletedAt: null },
      // Arquivar desativa novas operações, mas mantém o veículo e seu histórico consultáveis.
      data: {
        active: false,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Veículo não encontrado neste Espaço.');
    }

    return { id, archived: true };
  }
}
