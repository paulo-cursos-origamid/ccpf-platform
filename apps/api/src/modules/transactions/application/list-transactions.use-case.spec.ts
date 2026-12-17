import { TransactionType, CategoryDomain } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { ListTransactionsUseCase } from './list-transactions.use-case';

// Cenários de teste para ListTransactionsUseCase; cobre comportamentos e exceções relevantes da unidade.
describe('ListTransactionsUseCase', () => {
  let useCase: ListTransactionsUseCase;
  let findMany: jest.Mock;

  beforeEach(() => {
    findMany = jest.fn().mockResolvedValue([{ id: 'transaction-1' }]);

    useCase = new ListTransactionsUseCase({
      transaction: { findMany },
    } as unknown as PrismaService);
  });

  it('filtra transações pelas categorias do domínio DOMESTIC', async () => {
    await useCase.execute(
      'tenant-1',
      'user-1',
      undefined,
      undefined,
      CategoryDomain.DOMESTIC,
    );

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          tenantId: 'tenant-1',
          userId: 'user-1',
          category: {
            domains: { some: { domain: CategoryDomain.DOMESTIC } },
          },
        }),
      }),
    );
  });

  it('filtra pelo Espaço, usuário, exclusão lógica e vínculo ativo', async () => {
    const result = await useCase.execute('tenant-1', 'user-1');

    expect(result).toEqual([{ id: 'transaction-1' }]);
    expect(findMany).toHaveBeenCalledWith({
      where: {
        tenantId: 'tenant-1',
        userId: 'user-1',
        deletedAt: null,
        account: {
          accountMembers: {
            some: { userId: 'user-1', status: 'ACTIVE' },
          },
        },
      },
      include: {
        account: true,
        category: true,
        subCategory: true,
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  });

  it('aplica o filtro de tipo quando informado', async () => {
    await useCase.execute('tenant-1', 'user-1', TransactionType.EXPENSE);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          tenantId: 'tenant-1',
          userId: 'user-1',
          type: TransactionType.EXPENSE,
        }),
      }),
    );
  });

  it('não aplica filtro de tipo quando não informado', async () => {
    await useCase.execute('tenant-1', 'user-1');

    expect(findMany.mock.calls[0][0].where).not.toHaveProperty('type');
  });

  it('aplica o intervalo do mês quando informado', async () => {
    await useCase.execute('tenant-1', 'user-1', undefined, '2026-11');

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          date: {
            gte: new Date('2026-11-01T00:00:00.000Z'),
            lt: new Date('2026-12-01T00:00:00.000Z'),
          },
        }),
      }),
    );
  });

  it('não aplica filtro de data quando o mês não é informado', async () => {
    await useCase.execute('tenant-1', 'user-1');

    expect(findMany.mock.calls[0][0].where).not.toHaveProperty('date');
  });
});
