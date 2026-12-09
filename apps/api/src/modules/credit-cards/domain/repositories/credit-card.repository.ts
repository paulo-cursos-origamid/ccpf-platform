import { CreditCardEntity } from '../entities/credit-card.entity';

/**
 * Contrato de persistência dos cartões de crédito.
 *
 * Todas as operações recebem tenantId explicitamente
 * para garantir o isolamento entre Tenants.
 */
export abstract class CreditCardRepository {
  /** Cria a ocorrência a partir dos dados fornecidos. */
  abstract create(
    card: CreditCardEntity,
    tenantId: string,
  ): Promise<CreditCardEntity>;

  /** Executa a operação find By Id sobre o contexto informado. */
  abstract findById(
    id: string,
    tenantId: string,
  ): Promise<CreditCardEntity | null>;

  /** Lista as ocorrências que satisfaçam os filtros informados. */
  abstract findMany(tenantId: string): Promise<CreditCardEntity[]>;

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(
    card: CreditCardEntity,
    tenantId: string,
  ): Promise<CreditCardEntity>;
}
