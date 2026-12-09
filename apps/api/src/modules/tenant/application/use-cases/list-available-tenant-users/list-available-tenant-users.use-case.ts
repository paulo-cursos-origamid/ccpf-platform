import { Injectable } from '@nestjs/common';

import {
  AvailableTenantUser,
  TenantAvailableUserRepository,
} from '../../../domain/repositories/tenant-available-user.repository';

/** Dados recebidos pela operação List Available Tenant Users. */
export interface ListAvailableTenantUsersInput {
  tenantId: string;
}

/** Define o tipo usado por list Available Tenant Users na aplicação. */
export type ListAvailableTenantUsersOutput = AvailableTenantUser[];

/**
 * Lista os usuários globais que podem ser adicionados
 * ao Tenant atual.
 *
 * A autorização para acessar esta operação é garantida
 * pelo TenantContextGuard no controller.
 */
@Injectable()
export class ListAvailableTenantUsersUseCase {
  constructor(
    private readonly tenantAvailableUserRepository: TenantAvailableUserRepository,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(
    input: ListAvailableTenantUsersInput,
  ): Promise<ListAvailableTenantUsersOutput> {
    return this.tenantAvailableUserRepository.findAvailableByTenant(
      input.tenantId,
    );
  }
}
