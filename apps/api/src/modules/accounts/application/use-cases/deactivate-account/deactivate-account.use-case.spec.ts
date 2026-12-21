import { ConflictException, NotFoundException } from '@nestjs/common';

import { AccountEntity } from '../../../domain/entities/account.entity';
import { AccountMemberEntity } from '../../../domain/entities/account-member.entity';
import { AccountMemberRole } from '../../../domain/enums/account-member-role.enum';
import { AccountMemberStatus } from '../../../domain/enums/account-member-status.enum';
import { AccountStatus } from '../../../domain/enums/account-status.enum';
import { AccountType } from '../../../domain/enums/account-type.enum';
import { AccountStatusConflictError } from '../../../domain/errors/account-status-conflict.error';
import { AccountMemberRepository } from '../../../domain/repositories/account-member.repository';
import { AccountRepository } from '../../../domain/repositories/account.repository';
import { DeactivateAccountUseCase } from './deactivate-account.use-case';

describe('DeactivateAccountUseCase', () => {
  const accountMemberRepository = {
    findByAccountIdAndUserId: jest.fn(),
  } as unknown as jest.Mocked<AccountMemberRepository>;

  const accountRepository = {
    findById: jest.fn(),
    update: jest.fn(),
  } as unknown as jest.Mocked<AccountRepository>;

  const useCase = new DeactivateAccountUseCase(
    accountRepository,
    accountMemberRepository,
  );

  const input = {
    userId: 'user-1',
    tenantId: 'tenant-1',
    accountId: 'account-1',
  };

  const member = (role: AccountMemberRole, status: AccountMemberStatus) =>
    ({
      id: 'member-1',
      accountId: input.accountId,
      userId: input.userId,
      role,
      status,
    }) as AccountMemberEntity;

  const createAccount = () =>
    new AccountEntity({
      id: input.accountId,
      name: 'Conta principal',
      type: AccountType.CHECKING,
      currency: 'BRL',
      initialBalance: 1000,
      balance: 1250,
    });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('não permite operação sem vínculo ativo e autorizado', async () => {
    accountMemberRepository.findByAccountIdAndUserId.mockResolvedValue(null);

    await expect(useCase.execute(input)).rejects.toThrow(NotFoundException);
    expect(accountRepository.findById).not.toHaveBeenCalled();
    expect(accountRepository.update).not.toHaveBeenCalled();
  });

  it('não permite operação para membro bloqueado ou sem papel gerencial', async () => {
    accountMemberRepository.findByAccountIdAndUserId.mockResolvedValue(
      member(AccountMemberRole.MEMBER, AccountMemberStatus.ACTIVE),
    );

    await expect(useCase.execute(input)).rejects.toThrow(NotFoundException);
    expect(accountRepository.findById).not.toHaveBeenCalled();
  });

  it('busca a conta no Tenant informado e não atualiza quando ela não existe', async () => {
    accountMemberRepository.findByAccountIdAndUserId.mockResolvedValue(
      member(AccountMemberRole.OWNER, AccountMemberStatus.ACTIVE),
    );
    accountRepository.findById.mockResolvedValue(null);

    await expect(useCase.execute(input)).rejects.toThrow(NotFoundException);
    expect(accountRepository.findById).toHaveBeenCalledWith(
      input.accountId,
      input.tenantId,
    );
    expect(accountRepository.update).not.toHaveBeenCalled();
  });

  it('inativa a conta e persiste a alteração no Tenant informado', async () => {
    const account = createAccount();
    accountMemberRepository.findByAccountIdAndUserId.mockResolvedValue(
      member(AccountMemberRole.MANAGER, AccountMemberStatus.ACTIVE),
    );
    accountRepository.findById.mockResolvedValue(account);
    accountRepository.update.mockImplementation(async (updated) => updated);

    const result = await useCase.execute(input);

    expect(result.status).toBe(AccountStatus.INACTIVE);
    expect(result.balance).toBe(1250);
    expect(accountRepository.update).toHaveBeenCalledWith(
      account,
      input.tenantId,
      AccountStatus.ACTIVE,
    );
  });

  it('não persiste uma conta que já está inativa', async () => {
    const account = createAccount();
    account.deactivate();

    accountMemberRepository.findByAccountIdAndUserId.mockResolvedValue(
      member(AccountMemberRole.OWNER, AccountMemberStatus.ACTIVE),
    );
    accountRepository.findById.mockResolvedValue(account);

    await expect(useCase.execute(input)).rejects.toThrow(
      'Only active accounts can be modified',
    );
    expect(accountRepository.update).not.toHaveBeenCalled();
  });

  it('retorna conflito quando o status muda durante a inativação', async () => {
    const account = createAccount();
    accountMemberRepository.findByAccountIdAndUserId.mockResolvedValue(
      member(AccountMemberRole.OWNER, AccountMemberStatus.ACTIVE),
    );
    accountRepository.findById.mockResolvedValue(account);
    accountRepository.update.mockRejectedValue(
      new AccountStatusConflictError(),
    );

    await expect(useCase.execute(input)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });
});
