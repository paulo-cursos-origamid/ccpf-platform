import { randomUUID } from 'node:crypto';

/** Valores possíveis para user Role. */
export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  SUPPORT = 'SUPPORT',
}

/** Estrutura tipada usada pela aplicação para user Props. */
export interface UserProps {
  id?: string;

  name: string;
  email: string;
  password: string;

  role?: UserRole;

  isActive?: boolean;

  emailVerified?: boolean;
  verificationToken?: string | null;
  verificationTokenExpiresAt?: Date | null;

  refreshTokenHash?: string | null;

  passwordResetToken?: string | null;
  passwordResetExpiresAt?: Date | null;

  lastLoginAt?: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

/** Representa User no domínio e concentra suas validações e alterações de estado. */
export class UserEntity {
  private readonly _id: string;

  private _name: string;
  private _email: string;
  private _password: string;

  private _role: UserRole;

  private _isActive: boolean;

  private _deletedAt: Date | null;

  private _emailVerified: boolean;
  private _verificationToken: string | null;
  private _verificationTokenExpiresAt: Date | null;

  private _refreshTokenHash: string | null;

  private _passwordResetToken: string | null;
  private _passwordResetExpiresAt: Date | null;

  private _lastLoginAt: Date | null;

  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: UserProps) {
    this._id = props.id ?? randomUUID();

    this._name = props.name;
    this._email = props.email;
    this._password = props.password;

    this._role = props.role ?? UserRole.USER;

    this._isActive = props.isActive ?? true;

    this._deletedAt = props.deletedAt ?? null;

    this._emailVerified = props.emailVerified ?? false;
    this._verificationToken = props.verificationToken ?? null;
    this._verificationTokenExpiresAt = props.verificationTokenExpiresAt ?? null;

    this._refreshTokenHash = props.refreshTokenHash ?? null;

    this._passwordResetToken = props.passwordResetToken ?? null;
    this._passwordResetExpiresAt = props.passwordResetExpiresAt ?? null;

    this._lastLoginAt = props.lastLoginAt ?? null;

    this._createdAt = props.createdAt ?? new Date();
    this._updatedAt = props.updatedAt ?? new Date();
  }

  get id() {
    return this._id;
  }

  get name() {
    return this._name;
  }

  get email() {
    return this._email;
  }

  get password() {
    return this._password;
  }

  get role() {
    return this._role;
  }

  get isActive() {
    return this._isActive;
  }

  get deletedAt(): Date | null {
    return this._deletedAt;
  }

  get emailVerified() {
    return this._emailVerified;
  }

  get verificationToken() {
    return this._verificationToken;
  }

  get verificationTokenExpiresAt() {
    return this._verificationTokenExpiresAt;
  }

  get refreshTokenHash() {
    return this._refreshTokenHash;
  }

  get passwordResetToken() {
    return this._passwordResetToken;
  }

  get passwordResetExpiresAt() {
    return this._passwordResetExpiresAt;
  }

  get lastLoginAt(): Date | null {
    return this._lastLoginAt;
  }
  get createdAt() {
    return this._createdAt;
  }

  /** Executa a operação soft Delete sobre o contexto informado. */
  softDelete() {
    this._isActive = false;
    this._deletedAt = new Date();
    this.touch();
  }

  /** Restaura uma ocorrência arquivada para o estado ativo. */
  restore() {
    this._isActive = true;
    this._deletedAt = null;
    this.touch();
  }
  get updatedAt() {
    return this._updatedAt;
  }

  /** Atualiza name preservando as regras da entidade. */
  updateName(name: string) {
    this._name = name;
    this.touch();
  }
  /** Atualiza email preservando as regras da entidade. */
  updateEmail(email: string) {
    this._email = email;
    this.touch();
  }

  /** Executa a operação change Role sobre o contexto informado. */
  changeRole(role: UserRole) {
    this._role = role;
    this.touch();
  }
  /** Atualiza last Login preservando as regras da entidade. */
  updateLastLogin(): void {
    this._lastLoginAt = new Date();
    this.touch();
  }
  /** Executa a operação change Password sobre o contexto informado. */
  changePassword(hash: string) {
    this._password = hash;
    this._passwordResetToken = null;
    this._passwordResetExpiresAt = null;
    this.touch();
  }

  /** Executa a operação verify Email sobre o contexto informado. */
  verifyEmail() {
    this._emailVerified = true;
    this._verificationToken = null;
    this._verificationTokenExpiresAt = null;
    this.touch();
  }

  /** Executa a operação set Verification Token sobre o contexto informado. */
  setVerificationToken(token: string, expiresAt: Date) {
    this._verificationToken = token;
    this._verificationTokenExpiresAt = expiresAt;
    this.touch();
  }

  /** Executa a operação set Refresh Token sobre o contexto informado. */
  setRefreshToken(hash: string | null) {
    this._refreshTokenHash = hash;
    this.touch();
  }

  /** Executa a operação set Password Reset Token sobre o contexto informado. */
  setPasswordResetToken(token: string, expiresAt: Date) {
    this._passwordResetToken = token;
    this._passwordResetExpiresAt = expiresAt;
    this.touch();
  }

  /** Ativa a ocorrência e aplica as regras necessárias à transição. */
  activate() {
    this._isActive = true;
    this.touch();
  }

  /** Executa a operação deactivate sobre o contexto informado. */
  deactivate() {
    this._isActive = false;
    this.touch();
  }

  private touch() {
    this._updatedAt = new Date();
  }
}
