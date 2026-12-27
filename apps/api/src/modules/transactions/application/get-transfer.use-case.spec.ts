import { NotFoundException } from '@nestjs/common';
import { GetTransferUseCase } from './get-transfer.use-case';

describe('GetTransferUseCase', () => {
  const prisma = {
    transfer: {
      findFirst: jest.fn(),
    },
  };

  let useCase: GetTransferUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new GetTransferUseCase(prisma as never);
  });

  it('deve buscar a transferência dentro do tenant e validar acesso às duas contas', async () => {
    const transfer = {
      id: 'transfer-1',
      amount: '100.00',
      fromAccount: { id: 'account-1', name: 'Origem', currency: 'BRL' },
      toAccount: { id: 'account-2', name: 'Destino', currency: 'BRL' },
    };

    prisma.transfer.findFirst.mockResolvedValue(transfer);

    await expect(
      useCase.execute('tenant-1', 'user-1', 'transfer-1'),
    ).resolves.toEqual(transfer);

    expect(prisma.transfer.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'transfer-1',
        tenantId: 'tenant-1',
        deletedAt: null,
        fromAccount: {
          archivedAt: null,
          accountMembers: {
            some: { userId: 'user-1', status: 'ACTIVE' },
          },
        },
        toAccount: {
          archivedAt: null,
          accountMembers: {
            some: { userId: 'user-1', status: 'ACTIVE' },
          },
        },
      },
      include: {
        fromAccount: {
          select: { id: true, name: true, currency: true },
        },
        toAccount: {
          select: { id: true, name: true, currency: true },
        },
      },
    });
  });

  it('deve rejeitar transferência inexistente ou sem acesso', async () => {
    prisma.transfer.findFirst.mockResolvedValue(null);

    await expect(
      useCase.execute('tenant-1', 'user-1', 'transfer-invalida'),
    ).rejects.toThrow(NotFoundException);
  });
});
