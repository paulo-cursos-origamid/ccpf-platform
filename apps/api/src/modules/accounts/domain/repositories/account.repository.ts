import { AccountEntity } from '../entities/account.entity';

/**
 * Contrato de persistência das contas financeiras.
 *
 * O repositório recebe o tenantId explicitamente porque uma mesma
 * aplicação SaaS pode possuir contas com o mesmo identificador lógico
 * em diferentes Tenants.
 *
 * A implementação deve sempre garantir que as operações de leitura
 * e escrita respeitem o isolamento do Tenant.
 */
export abstract class AccountRepository {
  /** Cria a ocorrência a partir dos dados fornecidos e devolve a entidade resultante. */
  abstract create(
    account: AccountEntity,
    tenantId: string,
  ): Promise<AccountEntity>;

  /** Executa a operação find By Id sobre o contexto informado. */
  abstract findById(
    id: string,
    tenantId: string,
  ): Promise<AccountEntity | null>;

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(
    account: AccountEntity,
    tenantId: string,
  ): Promise<AccountEntity>;
}
