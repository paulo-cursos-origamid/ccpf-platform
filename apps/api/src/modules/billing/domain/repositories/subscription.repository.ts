import { SubscriptionEntity } from '../entities/subscription.entity';

/**
 * Define o contrato de persistência do domínio Subscription.
 *
 * A implementação concreta pertence à infraestrutura.
 */
export abstract class SubscriptionRepository {
  /** Cria a ocorrência a partir dos dados fornecidos. */
  abstract create(
    subscription: SubscriptionEntity,
  ): Promise<SubscriptionEntity>;

  /** Busca a ocorrência pelo identificador informado. */
  abstract findById(id: string): Promise<SubscriptionEntity | null>;

  /**
   * Retorna a assinatura corrente do Tenant.
   *
   * São consideradas correntes as assinaturas que ainda
   * representam um ciclo comercial não encerrado:
   *
   * - PENDING
   * - TRIALING
   * - ACTIVE
   * - PAST_DUE
   * - SUSPENDED
   */
  abstract findCurrentByTenant(
    tenantId: string,
  ): Promise<SubscriptionEntity | null>;

  /** Executa a operação find By Tenant sobre o contexto informado. */
  abstract findByTenant(tenantId: string): Promise<SubscriptionEntity[]>;

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(
    subscription: SubscriptionEntity,
  ): Promise<SubscriptionEntity>;
}
