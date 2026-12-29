import { PrismaService } from '../../../../infrastructure/database/prisma.service';

import { AccountEntity } from '../../domain/entities/account.entity';
import { AccountStatus } from '../../domain/enums/account-status.enum';
import { AccountType } from '../../domain/enums/account-type.enum';
import { AccountStatusConflictError } from '../../domain/errors/account-status-conflict.error';
import { PrismaAccountRepository } from './prisma-account.repository';

describe('PrismaAccountRepository', () => {
  const createdAt = new Date('2026-12-20T10:00:00.000Z');
  const updatedAt = new Date('2026-12-20T11:00:00.000Z');

  let prisma: any;
  let repository: PrismaAccountRepository;

  const rawAccount = (overrides: Record<string, unknown> = {}) => ({
    id: 'account-1',
    name: 'Conta principal',
    type: 'CHECKING',
    currency: 'BRL',
    initialBalance: 1000,
    balance: 1250,
    status: 'ACTIVE',
    archivedAt: null,
    createdAt,
    updatedAt,
    ...overrides,
  });

  const createAccount = () =>
    new AccountEntity({
      id: 'account-1',
      name: 'Conta atualizada',
      type: AccountType.CHECKING,
      currency: 'BRL',
      initialBalance: 1000,
      balance: 1250,
      createdAt,
      updatedAt,
    });

  beforeEach(() => {
    prisma = {
      account: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUnique: jest.fn().mockResolvedValue(
          rawAccount({
            name: 'Conta atualizada',
            updatedAt,
          }),
        ),
      },
    };

    repository = new PrismaAccountRepository(prisma as PrismaService);
  });

  describe('update', () => {
    it('atualiza somente se ID, Tenant e status esperado corresponderem', async () => {
      const account = createAccount();

      const result = await repository.update(
        account,
        'tenant-1',
        AccountStatus.ACTIVE,
      );

      expect(result).toBeInstanceOf(AccountEntity);
      expect(result.name).toBe('Conta atualizada');

      expect(prisma.account.updateMany).toHaveBeenCalledWith({
        where: {
          id: 'account-1',
          tenantId: 'tenant-1',
          status: AccountStatus.ACTIVE,
        },
        data: {
          name: 'Conta atualizada',
          type: AccountType.CHECKING,
          balance: 1250,
          status: AccountStatus.ACTIVE,
          archivedAt: null,
        },
      });

      expect(prisma.account.findUnique).toHaveBeenCalledWith({
        where: { id: 'account-1' },
      });
    });

    it('lança conflito quando o status esperado não corresponde mais', async () => {
      prisma.account.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        repository.update(
          createAccount(),
          'tenant-1',
          AccountStatus.ACTIVE,
        ),
      ).rejects.toBeInstanceOf(AccountStatusConflictError);

      expect(prisma.account.findUnique).not.toHaveBeenCalled();
    });

    it('não retorna entidade quando o registro desaparece após a atualização', async () => {
      prisma.account.findUnique.mockResolvedValue(null);

      await expect(
        repository.update(
          createAccount(),
          'tenant-1',
          AccountStatus.ACTIVE,
        ),
      ).rejects.toThrow('Account not found after update');
    });

    it('permite reativação somente quando o status anterior era INACTIVE', async () => {
      const account = new AccountEntity({
        id: 'account-1',
        name: 'Conta principal',
        type: AccountType.CHECKING,
        currency: 'BRL',
        initialBalance: 1000,
        balance: 1250,
        status: AccountStatus.INACTIVE,
        createdAt,
        updatedAt,
      });

      account.activate();

      prisma.account.findUnique.mockResolvedValue(
        rawAccount({
          status: AccountStatus.ACTIVE,
          updatedAt: account.updatedAt,
        }),
      );

      await repository.update(
        account,
        'tenant-1',
        AccountStatus.INACTIVE,
      );

      expect(prisma.account.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: 'account-1',
            tenantId: 'tenant-1',
            status: AccountStatus.INACTIVE,
          },
        }),
      );
    });
  });
});
