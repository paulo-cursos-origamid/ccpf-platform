import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { ManageVehiclesUseCase } from './manage-vehicles.use-case';

// Verifica cadastro, isolamento por Espaço e preservação do histórico do veículo.
describe('ManageVehiclesUseCase', () => {
  let useCase: ManageVehiclesUseCase;
  let findFirst: jest.Mock;
  let findMany: jest.Mock;
  let create: jest.Mock;
  let updateMany: jest.Mock;

  const vehicle = {
    id: 'vehicle-1',
    tenantId: 'tenant-1',
    name: 'Carro da família',
    plate: 'ABC1D23',
    active: true,
    deletedAt: null,
  };

  beforeEach(() => {
    findFirst = jest.fn().mockResolvedValue(null);
    findMany = jest.fn().mockResolvedValue([vehicle]);
    create = jest.fn().mockResolvedValue(vehicle);
    updateMany = jest.fn().mockResolvedValue({ count: 1 });

    useCase = new ManageVehiclesUseCase({
      vehicle: { findFirst, findMany, create, updateMany },
    } as unknown as PrismaService);
  });

  it('cadastra o veículo com placa normalizada e vínculo ao Espaço', async () => {
    const result = await useCase.create('tenant-1', {
      name: ' Carro da família ',
      plate: 'abc-1d23',
      brand: ' Toyota ',
      model: ' Corolla ',
    });

    expect(result).toEqual(vehicle);
    expect(findFirst).toHaveBeenCalledWith({
      where: {
        tenantId: 'tenant-1',
        plate: 'ABC1D23',
        deletedAt: null,
      },
      select: { id: true },
    });
    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tenantId: 'tenant-1',
        name: 'Carro da família',
        plate: 'ABC1D23',
        brand: 'Toyota',
        model: 'Corolla',
      }),
    });
  });

  it('cadastra a capacidade do tanque como Decimal em litros', async () => {
    await useCase.create('tenant-1', {
      name: 'Carro da família',
      plate: 'ABC1D23',
      brand: 'Toyota',
      model: 'Corolla',
      tankCapacity: 55.5,
    });

    const data = create.mock.calls[0][0].data;
    expect(data.tankCapacity.toString()).toBe('55.5');
  });

  it('cadastra veículo sem capacidade de tanque informada', async () => {
    await useCase.create('tenant-1', {
      name: 'Carro da família',
      plate: 'ABC1D23',
      brand: 'Toyota',
      model: 'Corolla',
    });

    expect(create.mock.calls[0][0].data.tankCapacity).toBeNull();
  });

  it('impede cadastrar placa já utilizada no mesmo Espaço', async () => {
    findFirst.mockResolvedValue(vehicle);

    await expect(
      useCase.create('tenant-1', {
        name: 'Outro carro',
        plate: 'ABC1D23',
        brand: 'Toyota',
        model: 'Corolla',
      }),
    ).rejects.toThrow(ConflictException);

    expect(create).not.toHaveBeenCalled();
  });


  it('rejeita placa que fica vazia após a normalização', async () => {
    await expect(
      useCase.create('tenant-1', {
        name: 'Carro',
        plate: '-------',
        brand: 'Toyota',
        model: 'Corolla',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(findFirst).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('rejeita placa com quantidade inválida de caracteres após normalização', async () => {
    await expect(
      useCase.create('tenant-1', {
        name: 'Carro',
        plate: 'ABC123456',
        brand: 'Toyota',
        model: 'Corolla',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(create).not.toHaveBeenCalled();
  });

  it('rejeita nome, marca ou modelo compostos somente por espaços', async () => {
    const baseInput = {
      name: 'Carro',
      plate: 'ABC1D23',
      brand: 'Toyota',
      model: 'Corolla',
    };

    for (const field of ['name', 'brand', 'model'] as const) {
      await expect(
        useCase.create('tenant-1', {
          ...baseInput,
          [field]: '   ',
        }),
      ).rejects.toThrow(BadRequestException);
    }

    expect(findFirst).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('converte violação concorrente de placa única em conflito', async () => {
    create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed',
        { code: 'P2002', clientVersion: 'test' },
      ),
    );

    await expect(
      useCase.create('tenant-1', {
        name: 'Carro',
        plate: 'ABC1D23',
        brand: 'Toyota',
        model: 'Corolla',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejeita placa inválida durante atualização', async () => {
    findFirst.mockResolvedValue(vehicle);

    await expect(
      useCase.update('tenant-1', 'vehicle-1', { plate: '---' }),
    ).rejects.toThrow(BadRequestException);

    expect(updateMany).not.toHaveBeenCalled();
  });

  it('converte violação concorrente de placa única em conflito na atualização', async () => {
    findFirst.mockResolvedValue(vehicle);
    updateMany.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed',
        { code: 'P2002', clientVersion: 'test' },
      ),
    );

    await expect(
      useCase.update('tenant-1', 'vehicle-1', { plate: 'XYZ9A88' }),
    ).rejects.toThrow(ConflictException);
  });

  it('lista somente veículos não excluídos do Espaço informado', async () => {
    const result = await useCase.list('tenant-2');

    expect(result).toEqual([vehicle]);
    expect(findMany).toHaveBeenCalledWith({
      where: { tenantId: 'tenant-2', deletedAt: null },
      orderBy: [{ active: 'desc' }, { name: 'asc' }],
    });
  });

  it('não permite consultar veículo de outro Espaço', async () => {
    findFirst.mockResolvedValue(null);

    await expect(
      useCase.get('tenant-1', 'vehicle-foreign'),
    ).rejects.toThrow(NotFoundException);
  });

  it('atualiza o veículo com filtro de Espaço também na escrita', async () => {
    const updatedVehicle = { ...vehicle, name: 'Carro atualizado' };
    findFirst
      .mockResolvedValueOnce(vehicle)
      .mockResolvedValueOnce(updatedVehicle);

    const result = await useCase.update('tenant-1', 'vehicle-1', {
      name: 'Carro atualizado',
    });

    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: 'vehicle-1',
        tenantId: 'tenant-1',
        deletedAt: null,
      },
      data: expect.objectContaining({
        name: 'Carro atualizado',
      }),
    });
    expect(result).toEqual(updatedVehicle);
  });

  it('atualiza a capacidade do tanque', async () => {
    const updatedVehicle = { ...vehicle, tankCapacity: new Prisma.Decimal(60) };
    findFirst
      .mockResolvedValueOnce(vehicle)
      .mockResolvedValueOnce(updatedVehicle);

    await useCase.update('tenant-1', 'vehicle-1', { tankCapacity: 60 });

    expect(updateMany.mock.calls[0][0].data.tankCapacity.toString()).toBe('60');
  });

  it('permite limpar a capacidade do tanque com null', async () => {
    const updatedVehicle = { ...vehicle, tankCapacity: null };
    findFirst
      .mockResolvedValueOnce(vehicle)
      .mockResolvedValueOnce(updatedVehicle);

    await useCase.update('tenant-1', 'vehicle-1', { tankCapacity: null });

    expect(updateMany.mock.calls[0][0].data.tankCapacity).toBeNull();
  });

  it('preserva a capacidade quando o campo não é enviado na atualização', async () => {
    const updatedVehicle = { ...vehicle, tankCapacity: new Prisma.Decimal(55) };
    findFirst
      .mockResolvedValueOnce(vehicle)
      .mockResolvedValueOnce(updatedVehicle);

    await useCase.update('tenant-1', 'vehicle-1', { name: 'Carro atualizado' });

    expect(updateMany.mock.calls[0][0].data.tankCapacity).toBeUndefined();
  });

  it('rejeita atualização quando o veículo não pertence ao Espaço', async () => {
    findFirst.mockResolvedValue(null);

    await expect(
      useCase.update('tenant-1', 'vehicle-foreign', { name: 'Alterado' }),
    ).rejects.toThrow(NotFoundException);

    expect(updateMany).not.toHaveBeenCalled();
  });

  it('impede trocar a placa por outra já utilizada no Espaço', async () => {
    findFirst
      .mockResolvedValueOnce(vehicle)
      .mockResolvedValueOnce({ id: 'vehicle-2' });

    await expect(
      useCase.update('tenant-1', 'vehicle-1', { plate: 'XYZ9A88' }),
    ).rejects.toThrow(ConflictException);

    expect(updateMany).not.toHaveBeenCalled();
  });

  it('arquiva sem excluir o registro nem apagar seu histórico', async () => {
    const result = await useCase.archive('tenant-1', 'vehicle-1');

    expect(result).toEqual({ id: 'vehicle-1', archived: true });
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: 'vehicle-1',
        tenantId: 'tenant-1',
        deletedAt: null,
      },
      data: { active: false },
    });
  });

  it('não arquiva veículo inexistente ou de outro Espaço', async () => {
    updateMany.mockResolvedValue({ count: 0 });

    await expect(
      useCase.archive('tenant-1', 'vehicle-foreign'),
    ).rejects.toThrow(NotFoundException);
  });
});
