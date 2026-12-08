import { randomUUID } from 'node:crypto';

import { TenantMemberStatus } from '../enums/tenant-member-status.enum';
import { TenantRole } from '../enums/tenant-role.enum';

import { TenantMemberOrigin } from '../enums/tenant-member-origin.enum';

/** Estrutura tipada usada pela aplicação para tenant Member Props. */
export interface TenantMemberProps {
  id?: string;
  tenantId: string;
  userId: string;
  role: TenantRole;
  status?: TenantMemberStatus;
  origin?: TenantMemberOrigin;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Representa a associação de um usuário a um Tenant.
 *
 * Um mesmo usuário pode pertencer a vários Tenants.
 *
 * A entidade controla:
 * - o vínculo com o Tenant;
 * - o usuário associado;
 * - o papel dentro do Tenant;
 * - o status do vínculo.
 */
export class TenantMemberEntity {
  private readonly _id: string;
  private readonly _tenantId: string;
  private readonly _userId: string;

  private _role: TenantRole;
  private _status: TenantMemberStatus;
  private _origin: TenantMemberOrigin;

  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: TenantMemberProps) {
    this.validateTenantId(props.tenantId);
    this.validateUserId(props.userId);

    this._id = props.id ?? randomUUID();
    this._tenantId = props.tenantId;
    this._userId = props.userId;

    this._role = props.role;
    this._status = props.status ?? TenantMemberStatus.ACTIVE;
    this._origin = props.origin ?? TenantMemberOrigin.EXISTING_USER;

    this._createdAt = props.createdAt ?? new Date();
    this._updatedAt = props.updatedAt ?? new Date();
  }

  get id(): string {
    return this._id;
  }

  get tenantId(): string {
    return this._tenantId;
  }

  get userId(): string {
    return this._userId;
  }

  get role(): TenantRole {
    return this._role;
  }

  get origin(): TenantMemberOrigin {
    return this._origin;
  }

  get status(): TenantMemberStatus {
    return this._status;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  /**
   * Altera o papel do usuário dentro do Tenant.
   */
  changeRole(role: TenantRole): void {
    this._role = role;
    this.touch();
  }

  /**
   * Bloqueia o acesso do usuário ao Tenant.
   */
  block(): void {
    this._status = TenantMemberStatus.BLOCKED;
    this.touch();
  }

  /**
   * Restaura o acesso de um membro bloqueado.
   */
  unblock(): void {
    this._status = TenantMemberStatus.ACTIVE;
    this.touch();
  }

  /**
   * Reativa uma associação que havia sido removida.
   *
   * A associação existente é reutilizada para preservar
   * o histórico do vínculo com o Tenant.
   */
  restore(): void {
    this._status = TenantMemberStatus.ACTIVE;
    this.touch();
  }

  /**
   * Remove o vínculo ativo do usuário com o Tenant.
   *
   * O registro permanece persistido com status REMOVED
   * para preservar o histórico da associação e permitir
   * que o limite de usuários deixe de contabilizá-lo.
   */
  remove(): void {
    this._status = TenantMemberStatus.REMOVED;
    this.touch();
  }

  private validateTenantId(tenantId: string): void {
    if (!tenantId.trim()) {
      throw new Error('TenantMember tenantId is required');
    }
  }

  private validateUserId(userId: string): void {
    if (!userId.trim()) {
      throw new Error('TenantMember userId is required');
    }
  }

  private touch(): void {
    this._updatedAt = new Date();
  }
}
