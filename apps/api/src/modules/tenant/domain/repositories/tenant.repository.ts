import { TenantEntity } from '../entities/tenant.entity';

/**
 * Define o contrato de persistência do domínio Tenant.
 *
 * A camada de domínio não conhece Prisma, PostgreSQL ou qualquer
 * tecnologia de persistência.
 *
 * A implementação concreta deste contrato ficará na camada
 * de infraestrutura.
 */
export abstract class TenantRepository {
  /** Cria a ocorrência a partir dos dados fornecidos. */
  abstract create(tenant: TenantEntity): Promise<TenantEntity>;

  /** Executa a operação find By Id sobre o contexto informado. */
  abstract findById(id: string): Promise<TenantEntity | null>;

  /** Executa a operação find By Slug sobre o contexto informado. */
  abstract findBySlug(slug: string): Promise<TenantEntity | null>;

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(tenant: TenantEntity): Promise<TenantEntity>;
}
