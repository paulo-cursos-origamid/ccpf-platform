import { CategoryDomain } from '@prisma/client';

import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { ListRecurringBillsUseCase } from './list-recurring-bills.use-case';

// Garante o isolamento por Espaço, membro ativo e domínio das categorias recorrentes.
describe('ListRecurringBillsUseCase', () => {
  let useCase: ListRecurringBillsUseCase;
  let findMany: jest.Mock;

  beforeEach(() => {
    findMany = jest.fn().mockResolvedValue([]);

    useCase = new ListRecurringBillsUseCase({
      recurringBill: { findMany },
    } as unknown as PrismaService);
  });

  it('filtra recorrências pelas categorias do domínio DOMESTIC', async () => {
    await useCase.execute('tenant-1', 'user-1', CategoryDomain.DOMESTIC);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          tenantId: 'tenant-1',
          category: {
            domains: { some: { domain: CategoryDomain.DOMESTIC } },
          },
          account: {
            archivedAt: null,
            accountMembers: {
              some: { userId: 'user-1', status: 'ACTIVE' },
            },
          },
        }),
      }),
    );
  });

  it('mantém a listagem geral quando nenhum domínio é informado', async () => {
    await useCase.execute('tenant-1', 'user-1');

    const query = findMany.mock.calls[0][0];

    expect(query.where.tenantId).toBe('tenant-1');
    expect(query.where).not.toHaveProperty('category');
  });
});
