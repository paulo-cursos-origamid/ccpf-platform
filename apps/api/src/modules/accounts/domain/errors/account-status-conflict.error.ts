/**
 * Indica que o status da conta foi alterado por outra operação
 * entre a leitura da entidade e a tentativa de persistência.
 *
 * O erro permite que a aplicação responda com HTTP 409,
 * sem acoplar o domínio ou a infraestrutura ao NestJS.
 */
export class AccountStatusConflictError extends Error {
  constructor() {
    super('Account status changed during the operation');
    this.name = 'AccountStatusConflictError';
  }
}
