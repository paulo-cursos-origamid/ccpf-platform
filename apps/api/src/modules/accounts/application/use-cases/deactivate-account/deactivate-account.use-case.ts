import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { AccountStatusConflictError } from '../../../domain/errors/account-status-conflict.error';
import { AccountMemberRole } from '../../../domain/enums/account-member-role.enum';
import { AccountMemberStatus } from '../../../domain/enums/account-member-status.enum';
import { AccountType } from '../../../domain/enums/account-type.enum';
import { AccountMemberRepository } from '../../../domain/repositories/account-member.repository';
import { AccountRepository } from '../../../domain/repositories/account.repository';

export interface DeactivateAccountInput {
  userId: string;
  tenantId: string;
  accountId: string;
}

export interface DeactivateAccountOutput {
  id: string;
  name: string;
  type: AccountType;
  currency: string;
  initialBalance: number;
  balance: number;
  status: string;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Inativa temporariamente uma conta sem remover seu histórico.
 * Somente OWNER e MANAGER com vínculo ativo podem executar a operação.
 */
@Injectable()
export class DeactivateAccountUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly accountMemberRepository: AccountMemberRepository,
  ) {}

  async execute(input: DeactivateAccountInput): Promise<DeactivateAccountOutput> {
    const member = await this.accountMemberRepository.findByAccountIdAndUserId(
      input.accountId,
      input.userId,
      input.tenantId,
    );

    if (
      !member ||
      member.status !== AccountMemberStatus.ACTIVE ||
      (member.role !== AccountMemberRole.OWNER &&
        member.role !== AccountMemberRole.MANAGER)
    ) {
      throw new NotFoundException('Account not found');
    }

    const account = await this.accountRepository.findById(
      input.accountId,
      input.tenantId,
    );

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    // Preserva o status lido para impedir que uma operação concorrente
    // sobrescreva uma transição mais recente no banco.
    const expectedStatus = account.status;
    account.deactivate();

    let updatedAccount: typeof account;
    try {
      updatedAccount = await this.accountRepository.update(
        account,
        input.tenantId,
        expectedStatus,
      );
    } catch (error) {
      if (error instanceof AccountStatusConflictError) {
        throw new ConflictException(
          'Account status changed. Refresh and try again.',
        );
      }
      throw error;
    }

    return {
      id: updatedAccount.id,
      name: updatedAccount.name,
      type: updatedAccount.type,
      currency: updatedAccount.currency,
      initialBalance: updatedAccount.initialBalance,
      balance: updatedAccount.balance,
      status: updatedAccount.status,
      archivedAt: updatedAccount.archivedAt,
      createdAt: updatedAccount.createdAt,
      updatedAt: updatedAccount.updatedAt,
    };
  }
}
