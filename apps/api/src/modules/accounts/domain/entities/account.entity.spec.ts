import { AccountEntity } from './account.entity';
import { AccountStatus } from '../enums/account-status.enum';
import { AccountType } from '../enums/account-type.enum';

describe('AccountEntity — transições de status', () => {
  const createAccount = (status = AccountStatus.ACTIVE) =>
    new AccountEntity({
      id: 'account-1',
      name: 'Conta principal',
      type: AccountType.CHECKING,
      currency: 'BRL',
      initialBalance: 1000,
      balance: 850,
      status,
    });

  it('inativa uma conta ativa sem alterar seu saldo ou histórico financeiro', () => {
    const account = createAccount();
    const originalBalance = account.balance;
    const originalInitialBalance = account.initialBalance;

    account.deactivate();

    expect(account.status).toBe(AccountStatus.INACTIVE);
    expect(account.balance).toBe(originalBalance);
    expect(account.initialBalance).toBe(originalInitialBalance);
    expect(account.archivedAt).toBeNull();
  });

  it('reativa uma conta temporariamente inativa', () => {
    const account = createAccount(AccountStatus.INACTIVE);

    account.activate();

    expect(account.status).toBe(AccountStatus.ACTIVE);
    expect(account.archivedAt).toBeNull();
  });

  it('não permite reativar uma conta arquivada', () => {
    const account = createAccount(AccountStatus.ARCHIVED);

    expect(() => account.activate()).toThrow(
      'Only inactive accounts can be activated',
    );
  });

  it('não permite inativar uma conta que já está inativa', () => {
    const account = createAccount(AccountStatus.INACTIVE);

    expect(() => account.deactivate()).toThrow(
      'Only active accounts can be modified',
    );
  });

  it('bloqueia edição cadastral enquanto a conta estiver inativa', () => {
    const account = createAccount(AccountStatus.INACTIVE);

    expect(() =>
      account.updateDetails('Novo nome', AccountType.SAVINGS),
    ).toThrow('Only active accounts can be modified');

    expect(account.name).toBe('Conta principal');
    expect(account.type).toBe(AccountType.CHECKING);
  });

  it('permite arquivar uma conta inativa preservando seu saldo', () => {
    const account = createAccount(AccountStatus.INACTIVE);
    const originalBalance = account.balance;

    account.archive();

    expect(account.status).toBe(AccountStatus.ARCHIVED);
    expect(account.archivedAt).toBeInstanceOf(Date);
    expect(account.balance).toBe(originalBalance);
  });

  it('não permite arquivar novamente uma conta arquivada', () => {
    const account = createAccount(AccountStatus.ARCHIVED);

    expect(() => account.archive()).toThrow('Account is already archived');
  });
});
