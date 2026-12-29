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

/**
 * Dados necessários para atualizar uma conta.
 */
export interface UpdateAccountInput {
  userId: string;
  tenantId: string;
  accountId: string;
  name: string;
  type: AccountType;
}

/**
 * Dados retornados após a atualização da conta.
 */
export interface UpdateAccountOutput {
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
 * Atualiza os dados cadastrais de uma conta.
 *
 * A alteração é permitida somente para OWNER e MANAGER.
 * A entidade AccountEntity permanece responsável pelas
 * regras próprias de alteração da conta.
 */
@Injectable()
export class UpdateAccountUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly accountMemberRepository: AccountMemberRepository,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: UpdateAccountInput): Promise<UpdateAccountOutput> {
    // Valida o vínculo do usuário com a conta dentro do Tenant.
    const currentMember =
      await this.accountMemberRepository.findByAccountIdAndUserId(
        input.accountId,
        input.userId,
        input.tenantId,
      );

    // Não expõe a existência da conta para usuários sem vínculo.
    if (!currentMember) {
      throw new NotFoundException('Account not found');
    }

    // Membros bloqueados não podem editar a conta.
    if (currentMember.status !== AccountMemberStatus.ACTIVE) {
      throw new NotFoundException('Account not found');
    }

    // Somente OWNER e MANAGER podem editar os dados da conta.
    if (
      currentMember.role !== AccountMemberRole.OWNER &&
      currentMember.role !== AccountMemberRole.MANAGER
    ) {
      throw new NotFoundException('Account not found');
    }

    // Busca a conta dentro do Tenant ativo.
    const account = await this.accountRepository.findById(
      input.accountId,
      input.tenantId,
    );

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    // Edições cadastrais só são permitidas enquanto a conta está ativa.
    const expectedStatus = account.status;
    account.updateDetails(input.name, input.type);

    // A persistência confirma que o status continua igual ao da leitura.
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
