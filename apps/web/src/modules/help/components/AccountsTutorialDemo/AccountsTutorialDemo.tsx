"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import {
  ArrowLeftRight,
  CheckCircle2,
  CircleDollarSign,
  Coins,
  Info,
  Plus,
  Search,
  WalletCards,
} from "@/components/icons";

import styles from "./AccountsTutorialDemo.module.scss";

type AccountType =
  | "CASH"
  | "CHECKING"
  | "SAVINGS"
  | "DIGITAL"
  | "INVESTMENT"
  | "OTHER";

type DemoAccount = {
  id: string;
  name: string;
  type: AccountType;
  currency: string;
  initialBalance: number;
  balance: number;
  status: "ACTIVE" | "ARCHIVED";
};

type MovementType = "INCOME" | "EXPENSE" | "TRANSFER";

type DemoMovement = {
  id: string;
  date: string;
  title: string;
  type: MovementType;
  amount: number;
  category: string;
  accountId?: string;
  fromAccountId?: string;
  toAccountId?: string;
  description?: string;
};

type DemoView =
  | "accounts"
  | "create"
  | "details"
  | "movements"
  | "transfer";

type MovementFilter = "ALL" | MovementType;

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  CASH: "Dinheiro",
  CHECKING: "Conta corrente",
  SAVINGS: "Poupança",
  DIGITAL: "Conta digital",
  INVESTMENT: "Investimento",
  OTHER: "Outro",
};

const INITIAL_ACCOUNTS: DemoAccount[] = [
  {
    id: "account-checking",
    name: "Conta principal",
    type: "CHECKING",
    currency: "BRL",
    initialBalance: 3500,
    balance: 7248.7,
    status: "ACTIVE",
  },
  {
    id: "account-savings",
    name: "Poupança",
    type: "SAVINGS",
    currency: "BRL",
    initialBalance: 8000,
    balance: 8500,
    status: "ACTIVE",
  },
  {
    id: "account-cash",
    name: "Dinheiro em carteira",
    type: "CASH",
    currency: "BRL",
    initialBalance: 500,
    balance: 415,
    status: "ACTIVE",
  },
  {
    id: "account-digital",
    name: "Conta digital",
    type: "DIGITAL",
    currency: "BRL",
    initialBalance: 1200,
    balance: 1200,
    status: "ACTIVE",
  },
];

const INITIAL_MOVEMENTS: DemoMovement[] = [
  {
    id: "movement-1",
    date: "2026-12-05",
    title: "Salário",
    type: "INCOME",
    amount: 4800,
    category: "Salário",
    accountId: "account-checking",
  },
  {
    id: "movement-2",
    date: "2026-12-04",
    title: "Supermercado",
    type: "EXPENSE",
    amount: 385.4,
    category: "Alimentação",
    accountId: "account-checking",
  },
  {
    id: "movement-3",
    date: "2026-12-03",
    title: "Conta de energia",
    type: "EXPENSE",
    amount: 165.9,
    category: "Moradia",
    accountId: "account-checking",
  },
  {
    id: "movement-4",
    date: "2026-12-02",
    title: "Transferência entre contas",
    type: "TRANSFER",
    amount: 500,
    category: "Transferência",
    fromAccountId: "account-checking",
    toAccountId: "account-savings",
    description: "Reserva financeira",
  },
  {
    id: "movement-5",
    date: "2026-12-01",
    title: "Compra na padaria",
    type: "EXPENSE",
    amount: 85,
    category: "Alimentação",
    accountId: "account-cash",
  },
];

const VIEW_HELP: Record<DemoView, { title: string; description: string }> = {
  accounts: {
    title: "Organize suas contas",
    description:
      "A listagem reúne suas contas financeiras, tipos, moedas e saldos atuais. Abra os detalhes de uma conta para conferir outras informações.",
  },
  create: {
    title: "Cadastre uma conta",
    description:
      "Informe o nome, o tipo, a moeda e o saldo inicial. O saldo inicial representa o valor existente na data em que você começou o controle financeiro.",
  },
  details: {
    title: "Consulte os detalhes",
    description:
      "Compare o saldo atual com o saldo inicial e confira o tipo e a moeda da conta. O saldo atual considera as movimentações demonstrativas.",
  },
  movements: {
    title: "Acompanhe as movimentações",
    description:
      "Utilize os filtros por conta, tipo e período para localizar entradas, saídas e transferências.",
  },
  transfer: {
    title: "Transfira entre contas",
    description:
      "Escolha contas diferentes, informe o valor e uma descrição. A simulação atualiza o saldo da origem e do destino.",
  },
};

function formatCurrency(value: number, currency = "BRL") {
  const validCurrency = /^[A-Z]{3}$/.test(currency) ? currency : "BRL";

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: validCurrency,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR").format(
    new Date(`${value}T12:00:00`),
  );
}

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function AccountsTutorialDemo() {
  const [view, setView] = useState<DemoView>("accounts");

  const [accounts, setAccounts] =
    useState<DemoAccount[]>(INITIAL_ACCOUNTS);

  const [movements, setMovements] =
    useState<DemoMovement[]>(INITIAL_MOVEMENTS);

  const [selectedAccountId, setSelectedAccountId] =
    useState("account-checking");

  const [accountSearch, setAccountSearch] = useState("");

  const [movementAccount, setMovementAccount] = useState("ALL");
  const [movementType, setMovementType] =
    useState<MovementFilter>("ALL");

  const [movementSearch, setMovementSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] =
    useState<AccountType>("CHECKING");
  const [currency, setCurrency] = useState("BRL");
  const [initialBalance, setInitialBalance] = useState("0");

  const [fromAccountId, setFromAccountId] =
    useState("account-checking");

  const [toAccountId, setToAccountId] =
    useState("account-savings");

  const [transferAmount, setTransferAmount] = useState("");
  const [transferDescription, setTransferDescription] = useState("");

  const [formError, setFormError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [activeDemoField, setActiveDemoField] = useState<string | null>(null);
  const [animationMessage, setAnimationMessage] = useState("");
  const animationRunRef = useRef(0);

  useEffect(() => {
    return () => {
      animationRunRef.current += 1;
    };
  }, []);

  const selectedAccount = accounts.find(
    (account) => account.id === selectedAccountId,
  );

  const filteredAccounts = useMemo(() => {
    const term = accountSearch.trim().toLocaleLowerCase("pt-BR");

    if (!term) return accounts;

    return accounts.filter((account) =>
      [
        account.name,
        ACCOUNT_TYPE_LABELS[account.type],
        account.currency,
      ].some((value) =>
        value.toLocaleLowerCase("pt-BR").includes(term),
      ),
    );
  }, [accounts, accountSearch]);

  const filteredMovements = useMemo(() => {
    const term = movementSearch.trim().toLocaleLowerCase("pt-BR");

    return movements.filter((movement) => {
      const belongsToAccount =
        movementAccount === "ALL" ||
        movement.accountId === movementAccount ||
        movement.fromAccountId === movementAccount ||
        movement.toAccountId === movementAccount;

      const matchesType =
        movementType === "ALL" || movement.type === movementType;

      const matchesSearch =
        !term ||
        [
          movement.title,
          movement.category,
          movement.description ?? "",
        ].some((value) =>
          value.toLocaleLowerCase("pt-BR").includes(term),
        );

      const afterStart = !startDate || movement.date >= startDate;
      const beforeEnd = !endDate || movement.date <= endDate;

      return (
        belongsToAccount &&
        matchesType &&
        matchesSearch &&
        afterStart &&
        beforeEnd
      );
    });
  }, [
    movements,
    movementAccount,
    movementType,
    movementSearch,
    startDate,
    endDate,
  ]);

  const accountMovements = useMemo(() => {
    if (!selectedAccount) return [];

    return movements.filter(
      (movement) =>
        movement.accountId === selectedAccount.id ||
        movement.fromAccountId === selectedAccount.id ||
        movement.toAccountId === selectedAccount.id,
    );
  }, [movements, selectedAccount]);

  const totalBalance = accounts.reduce(
    (total, account) =>
      account.currency === "BRL" && account.status === "ACTIVE"
        ? total + account.balance
        : total,
    0,
  );

  function navigate(nextView: DemoView) {
    setView(nextView);
    setFormError("");
    setFeedback("");
  }

  function stopTypingAnimation() {
    animationRunRef.current += 1;
    setIsAutoPlaying(false);
    setActiveDemoField(null);
    setAnimationMessage("");
  }

  async function runTypingAnimation(targetView: "create" | "transfer") {
    const runId = ++animationRunRef.current;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const wait = (duration: number) =>
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, reducedMotion ? 0 : duration);
      });

    const isCurrentRun = () => animationRunRef.current === runId;

    const typeValue = async (
      fieldId: string,
      value: string,
      update: (nextValue: string) => void,
    ) => {
      if (!isCurrentRun()) return false;

      const fieldLabels: Record<string, string> = {
        "account-name-demo": "Nome da conta",
        "account-type-demo": "Tipo de conta",
        "account-currency-demo": "Moeda",
        "account-balance-demo": "Saldo inicial",
        "transfer-from-demo": "Conta de origem",
        "transfer-to-demo": "Conta de destino",
        "transfer-amount-demo": "Valor da transferência",
        "transfer-description-demo": "Descrição",
      };

      setActiveDemoField(fieldId);
      setAnimationMessage(`Preenchendo: ${fieldLabels[fieldId] ?? "campo"}`);
      document.getElementById(fieldId)?.focus();

      for (let index = 1; index <= value.length; index += 1) {
        if (!isCurrentRun()) return false;

        update(value.slice(0, index));
        await wait(120);
      }

      await wait(350);
      return isCurrentRun();
    };

    const selectValue = async (fieldId: string, update: () => void) => {
      if (!isCurrentRun()) return false;

      const fieldLabels: Record<string, string> = {
        "account-type-demo": "Tipo de conta",
        "transfer-from-demo": "Conta de origem",
        "transfer-to-demo": "Conta de destino",
      };

      setActiveDemoField(fieldId);
      setAnimationMessage(`Selecionando: ${fieldLabels[fieldId] ?? "opção"}`);
      document.getElementById(fieldId)?.focus();
      await wait(900);

      if (!isCurrentRun()) return false;

      update();
      await wait(450);
      return isCurrentRun();
    };

    setIsAutoPlaying(true);
    setActiveDemoField(null);
    setAnimationMessage("Preparando demonstração...");
    setFormError("");
    setFeedback("");
    setView(targetView);

    if (targetView === "create") {
      setAccountName("");
      setAccountType("CHECKING");
      setCurrency("");
      setInitialBalance("");

      await wait(450);

      if (!(await typeValue("account-name-demo", "Reserva de emergência", setAccountName))) return;
      if (!(await selectValue("account-type-demo", () => setAccountType("SAVINGS")))) return;
      if (!(await typeValue("account-currency-demo", "BRL", setCurrency))) return;
      if (!(await typeValue("account-balance-demo", "2500.00", setInitialBalance))) return;
    } else {
      setFromAccountId("account-checking");
      setToAccountId("account-savings");
      setTransferAmount("");
      setTransferDescription("");

      await wait(450);

      if (!(await selectValue("transfer-from-demo", () => setFromAccountId("account-checking")))) return;
      if (!(await selectValue("transfer-to-demo", () => setToAccountId("account-savings")))) return;
      if (!(await typeValue("transfer-amount-demo", "350.00", setTransferAmount))) return;
      if (!(await typeValue("transfer-description-demo", "Reserva mensal", setTransferDescription))) return;
    }

    if (isCurrentRun()) {
      setActiveDemoField(null);
      setIsAutoPlaying(false);
      setAnimationMessage("Preenchimento concluído. Confira os dados e execute a simulação.");
    }
  }

  function openAccount(accountId: string) {
    stopTypingAnimation();
    setSelectedAccountId(accountId);
    navigate("details");
  }

  function handleCreateAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFeedback("");

    const normalizedName = accountName.trim();
    const normalizedCurrency = currency.trim().toUpperCase();
    const parsedBalance = Number(initialBalance.replace(",", "."));

    if (!normalizedName) {
      setFormError("Informe o nome da conta.");
      return;
    }

    if (!/^[A-Z]{3}$/.test(normalizedCurrency)) {
      setFormError("Informe um código de moeda válido, como BRL.");
      return;
    }

    if (!Number.isFinite(parsedBalance)) {
      setFormError("Informe um saldo inicial válido.");
      return;
    }

    const id = `account-${Date.now()}`;

    const newAccount: DemoAccount = {
      id,
      name: normalizedName,
      type: accountType,
      currency: normalizedCurrency,
      initialBalance: parsedBalance,
      balance: parsedBalance,
      status: "ACTIVE",
    };

    setAccounts((current) => [newAccount, ...current]);
    setSelectedAccountId(id);

    setAccountName("");
    setAccountType("CHECKING");
    setCurrency("BRL");
    setInitialBalance("0");

    setFeedback(`A conta "${normalizedName}" foi criada na demonstração.`);
    setView("accounts");
  }

  function handleTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFeedback("");

    const amount = Number(transferAmount.replace(",", "."));

    const source = accounts.find(
      (account) => account.id === fromAccountId,
    );

    const destination = accounts.find(
      (account) => account.id === toAccountId,
    );

    if (!source || !destination) {
      setFormError("Selecione as contas de origem e destino.");
      return;
    }

    if (source.id === destination.id) {
      setFormError("Selecione contas de origem e destino diferentes.");
      return;
    }

    if (source.currency !== destination.currency) {
      setFormError(
        "Nesta demonstração, a transferência exige contas na mesma moeda.",
      );
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Informe um valor válido para a transferência.");
      return;
    }

    if (amount > source.balance) {
      setFormError("O saldo da conta de origem é insuficiente nesta simulação.");
      return;
    }

    const description = transferDescription.trim();
    const movementDate = getLocalDate();

    setAccounts((current) =>
      current.map((account) => {
        if (account.id === source.id) {
          return { ...account, balance: account.balance - amount };
        }

        if (account.id === destination.id) {
          return { ...account, balance: account.balance + amount };
        }

        return account;
      }),
    );

    setMovements((current) => [
      {
        id: `transfer-${Date.now()}`,
        date: movementDate,
        title: description || "Transferência entre contas",
        type: "TRANSFER",
        amount,
        category: "Transferência",
        fromAccountId: source.id,
        toAccountId: destination.id,
        description,
      },
      ...current,
    ]);

    setTransferAmount("");
    setTransferDescription("");

    setMovementAccount("ALL");
    setMovementType("ALL");
    setMovementSearch("");
    setStartDate("");
    setEndDate("");

    setFeedback(
      `Transferência de ${formatCurrency(amount, source.currency)} simulada com sucesso.`,
    );

    setView("accounts");
  }

  function getMovementAccountLabel(movement: DemoMovement) {
    if (movement.type === "TRANSFER") {
      const source = accounts.find(
        (account) => account.id === movement.fromAccountId,
      );

      const destination = accounts.find(
        (account) => account.id === movement.toAccountId,
      );

      return `${source?.name ?? "—"} → ${destination?.name ?? "—"}`;
    }

    return (
      accounts.find((account) => account.id === movement.accountId)?.name ??
      "—"
    );
  }

  function getMovementCurrency(movement: DemoMovement) {
    const accountId =
      movement.type === "TRANSFER"
        ? movement.fromAccountId
        : movement.accountId;

    return (
      accounts.find((account) => account.id === accountId)?.currency ?? "BRL"
    );
  }

  function renderMovements(items: DemoMovement[]) {
    if (items.length === 0) {
      return (
        <div className={styles.empty}>
          <Info size={22} />
          <strong>Nenhuma movimentação encontrada</strong>
          <span>Experimente alterar os filtros ou realizar uma transferência demonstrativa.</span>
        </div>
      );
    }

    return (
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Data</th>
              <th>Movimentação</th>
              <th>Conta</th>
              <th>Categoria</th>
              <th>Situação</th>
              <th className={styles.amountColumn}>Valor</th>
            </tr>
          </thead>

          <tbody>
            {items.map((movement) => {
              const amountClass =
                movement.type === "INCOME"
                  ? styles.income
                  : movement.type === "EXPENSE"
                    ? styles.expense
                    : styles.transfer;

              const prefix =
                movement.type === "INCOME"
                  ? "+"
                  : movement.type === "EXPENSE"
                    ? "−"
                    : "";

              const movementLabel =
                movement.type === "INCOME"
                  ? "Entrada"
                  : movement.type === "EXPENSE"
                    ? "Saída"
                    : "Transferência";

              return (
                <tr key={movement.id}>
                  <td>{formatDate(movement.date)}</td>
                  <td>
                    <strong>{movement.title}</strong>
                    {movement.description && (
                      <small>{movement.description}</small>
                    )}
                  </td>
                  <td>{getMovementAccountLabel(movement)}</td>
                  <td>{movement.category}</td>
                  <td>
                    <span className={styles.completed}>Concluída</span>
                  </td>
                  <td className={`${styles.amount} ${amountClass}`}>
                    <small>{movementLabel}</small>
                    {prefix}
                    {formatCurrency(
                      movement.amount,
                      getMovementCurrency(movement),
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section
      className={styles.demo}
      aria-label="Demonstração interativa do módulo de contas"
    >
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>DEMONSTRAÇÃO INTERATIVA</span>
          <h3>Contas e movimentações</h3>
          <p>Cadastre contas, consulte saldos e experimente transferências.</p>
        </div>

        <span className={styles.demoBadge}>Dados fictícios</span>
      </header>

      <nav className={styles.navigation} aria-label="Etapas da demonstração">
        <button
          type="button"
          className={view === "accounts" || view === "details" ? styles.navActive : styles.navButton}
          onClick={() => navigate("accounts")}
        >
          <WalletCards size={16} />
          Contas
        </button>

        <button
          type="button"
          className={view === "create" ? styles.navActive : styles.navButton}
          onClick={() => navigate("create")}
        >
          <Plus size={16} />
          Nova conta
        </button>

        <button
          type="button"
          className={view === "movements" ? styles.navActive : styles.navButton}
          onClick={() => navigate("movements")}
        >
          <ArrowLeftRight size={16} />
          Movimentações
        </button>

        <button
          type="button"
          className={view === "transfer" ? styles.navActive : styles.navButton}
          onClick={() => navigate("transfer")}
        >
          <Coins size={16} />
          Transferência
        </button>
      </nav>

      <div className={styles.animationControls} aria-label="Demonstrações automáticas">
        <button
          type="button"
          className={styles.secondaryButton}
          disabled={isAutoPlaying}
          onClick={() => void runTypingAnimation("create")}
        >
          Assistir ao cadastro
        </button>

        <button
          type="button"
          className={styles.secondaryButton}
          disabled={isAutoPlaying}
          onClick={() => void runTypingAnimation("transfer")}
        >
          Assistir à transferência
        </button>

        {isAutoPlaying && (
          <button
            type="button"
            className={styles.linkButton}
            onClick={stopTypingAnimation}
          >
            Interromper animação
          </button>
        )}
      </div>

      {animationMessage && (
        <div className={styles.animationStatus} role="status" aria-live="polite">
          {isAutoPlaying && <span className={styles.animationPulse} />}
          {animationMessage}
        </div>
      )}

      {feedback && (
        <div className={styles.success} role="status">
          <CheckCircle2 size={18} />
          <span>{feedback}</span>
        </div>
      )}

      <div className={styles.contentGrid}>
        <main className={styles.main}>
          {view === "accounts" && (
            <>
              <div className={styles.sectionHeader}>
                <div>
                  <h4>Contas financeiras</h4>
                  <p>
                    {accounts.length} conta{accounts.length !== 1 ? "s" : ""} cadastrada{accounts.length !== 1 ? "s" : ""}
                  </p>
                </div>

                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => navigate("create")}
                >
                  <Plus size={17} />
                  Nova conta
                </button>
              </div>

              <div className={styles.balanceCard}>
                <span>Saldo total das contas em BRL</span>
                <strong>{formatCurrency(totalBalance)}</strong>
                <small>Somatório dos saldos atuais das contas ativas em reais</small>
              </div>

              <label className={styles.searchField}>
                <Search size={17} />
                <input
                  type="search"
                  value={accountSearch}
                  onChange={(event) => setAccountSearch(event.target.value)}
                  placeholder="Pesquisar conta por nome, tipo ou moeda"
                  aria-label="Pesquisar contas"
                />
              </label>

              {filteredAccounts.length === 0 ? (
                <div className={styles.empty}>
                  <strong>Nenhuma conta encontrada</strong>
                  <span>Altere sua pesquisa ou cadastre uma nova conta.</span>
                </div>
              ) : (
                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Nome</th>
                        <th>Tipo</th>
                        <th>Moeda</th>
                        <th>Saldo</th>
                        <th>Status</th>
                        <th>Ações</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredAccounts.map((account) => (
                        <tr key={account.id}>
                          <td>
                            <strong className={styles.accountName}>
                              {account.name}
                            </strong>
                          </td>
                          <td>{ACCOUNT_TYPE_LABELS[account.type]}</td>
                          <td>{account.currency}</td>
                          <td className={styles.balanceValue}>
                            {formatCurrency(account.balance, account.currency)}
                          </td>
                          <td>
                            <span className={styles.completed}>Ativa</span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className={styles.linkButton}
                              onClick={() => openAccount(account.id)}
                            >
                              Detalhes
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {view === "create" && (
            <>
              <div className={styles.sectionHeader}>
                <div>
                  <h4>Nova conta</h4>
                  <p>Preencha os campos para cadastrar uma conta fictícia.</p>
                </div>
              </div>

              <form
                className={styles.form}
                onSubmit={handleCreateAccount}
              >
                <label className={`${styles.field} ${activeDemoField === "account-name-demo" ? styles.fieldTyping : ""}`}>
                  <span>Nome da conta <b>*</b></span>
                  <input
                    id="account-name-demo"
                    type="text"
                    value={accountName}
                    onChange={(event) => setAccountName(event.target.value)}
                    placeholder="Ex.: Conta principal"
                    maxLength={100}
                    required
                  />
                </label>

                <label className={`${styles.field} ${activeDemoField === "account-type-demo" ? styles.fieldTyping : ""}`}>
                  <span>Tipo <b>*</b></span>
                  <select
                    id="account-type-demo"
                    value={accountType}
                    onChange={(event) =>
                      setAccountType(event.target.value as AccountType)
                    }
                    required
                  >
                    {Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className={styles.fieldRow}>
                  <label className={`${styles.field} ${activeDemoField === "account-currency-demo" ? styles.fieldTyping : ""}`}>
                    <span>Moeda <b>*</b></span>
                    <input
                      id="account-currency-demo"
                      type="text"
                      value={currency}
                      onChange={(event) =>
                        setCurrency(event.target.value.toUpperCase())
                      }
                      placeholder="BRL"
                      maxLength={3}
                      required
                    />
                    <small>Informe o código de três letras, como BRL.</small>
                  </label>

                  <label className={`${styles.field} ${activeDemoField === "account-balance-demo" ? styles.fieldTyping : ""}`}>
                    <span>Saldo inicial <b>*</b></span>
                    <input
                      id="account-balance-demo"
                      type="number"
                      value={initialBalance}
                      onChange={(event) =>
                        setInitialBalance(event.target.value)
                      }
                      step="0.01"
                      placeholder="0,00"
                      required
                    />
                  </label>
                </div>

                <div className={styles.hint}>
                  <Info size={17} />
                  O saldo inicial é o valor existente na conta na data de início do controle. Não cadastre esse mesmo valor novamente como receita.
                </div>

                {formError && (
                  <div className={styles.error} role="alert">
                    {formError}
                  </div>
                )}

                <div className={styles.formActions}>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => navigate("accounts")}
                  >
                    Cancelar
                  </button>

                  <button type="submit" className={styles.primaryButton}>
                    <Plus size={16} />
                    Criar conta
                  </button>
                </div>
              </form>
            </>
          )}

          {view === "details" && (
            <>
              {selectedAccount ? (
                <>
                  <div className={styles.sectionHeader}>
                    <div>
                      <span className={styles.eyebrow}>DETALHES DA CONTA</span>
                      <h4>{selectedAccount.name}</h4>
                      <p>Informações e movimentações associadas à conta.</p>
                    </div>

                    <button
                      type="button"
                      className={styles.secondaryButton}
                      onClick={() => navigate("accounts")}
                    >
                      Voltar às contas
                    </button>
                  </div>

                  <div className={styles.detailGrid}>
                    <article className={styles.detailCard}>
                      <CircleDollarSign size={20} />
                      <span>Saldo atual</span>
                      <strong>
                        {formatCurrency(
                          selectedAccount.balance,
                          selectedAccount.currency,
                        )}
                      </strong>
                    </article>

                    <article className={styles.detailCard}>
                      <WalletCards size={20} />
                      <span>Saldo inicial</span>
                      <strong>
                        {formatCurrency(
                          selectedAccount.initialBalance,
                          selectedAccount.currency,
                        )}
                      </strong>
                    </article>

                    <article className={styles.detailCard}>
                      <Coins size={20} />
                      <span>Tipo</span>
                      <strong>
                        {ACCOUNT_TYPE_LABELS[selectedAccount.type]}
                      </strong>
                    </article>

                    <article className={styles.detailCard}>
                      <Info size={20} />
                      <span>Moeda</span>
                      <strong>{selectedAccount.currency}</strong>
                    </article>
                  </div>

                  <div className={styles.sectionHeader}>
                    <div>
                      <h4>Movimentações da conta</h4>
                      <p>
                        {accountMovements.length} registro
                        {accountMovements.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      className={styles.linkButton}
                      onClick={() => {
                        setMovementAccount(selectedAccount.id);
                        navigate("movements");
                      }}
                    >
                      Ver histórico completo
                    </button>
                  </div>

                  {renderMovements(accountMovements)}
                </>
              ) : (
                <div className={styles.empty}>
                  <strong>Selecione uma conta</strong>
                  <button
                    type="button"
                    className={styles.linkButton}
                    onClick={() => navigate("accounts")}
                  >
                    Voltar à listagem
                  </button>
                </div>
              )}
            </>
          )}

          {view === "movements" && (
            <>
              <div className={styles.sectionHeader}>
                <div>
                  <h4>Movimentações</h4>
                  <p>Consulte o histórico financeiro das suas contas.</p>
                </div>
                <span className={styles.movementCount}>
                  {filteredMovements.length} registro
                  {filteredMovements.length !== 1 ? "s" : ""}
                </span>
              </div>

              <div className={styles.accountFilters}>
                <button
                  type="button"
                  className={movementAccount === "ALL" ? styles.filterActive : styles.filterButton}
                  onClick={() => setMovementAccount("ALL")}
                >
                  Todas
                </button>

                {accounts.map((account) => (
                  <button
                    type="button"
                    key={account.id}
                    className={movementAccount === account.id ? styles.filterActive : styles.filterButton}
                    onClick={() => setMovementAccount(account.id)}
                  >
                    {account.name}
                  </button>
                ))}
              </div>

              <div className={styles.filters}>
                <label className={styles.field}>
                  <span>Pesquisar</span>
                  <input
                    type="search"
                    value={movementSearch}
                    onChange={(event) => setMovementSearch(event.target.value)}
                    placeholder="Descrição ou categoria"
                  />
                </label>

                <label className={styles.field}>
                  <span>Tipo</span>
                  <select
                    value={movementType}
                    onChange={(event) =>
                      setMovementType(event.target.value as MovementFilter)
                    }
                  >
                    <option value="ALL">Todos</option>
                    <option value="INCOME">Entradas</option>
                    <option value="EXPENSE">Saídas</option>
                    <option value="TRANSFER">Transferências</option>
                  </select>
                </label>

                <label className={styles.field}>
                  <span>De</span>
                  <input
                    type="date"
                    value={startDate}
                    max={endDate || undefined}
                    onChange={(event) => setStartDate(event.target.value)}
                  />
                </label>

                <label className={styles.field}>
                  <span>Até</span>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(event) => setEndDate(event.target.value)}
                  />
                </label>
              </div>

              <div className={styles.filterActions}>
                <button
                  type="button"
                  className={styles.linkButton}
                  onClick={() => {
                    setMovementAccount("ALL");
                    setMovementType("ALL");
                    setMovementSearch("");
                    setStartDate("");
                    setEndDate("");
                  }}
                >
                  Limpar filtros
                </button>
              </div>

              {renderMovements(filteredMovements)}
            </>
          )}

          {view === "transfer" && (
            <>
              <div className={styles.sectionHeader}>
                <div>
                  <h4>Nova transferência</h4>
                  <p>Mova valores entre duas contas diferentes.</p>
                </div>
              </div>

              <form className={styles.form} onSubmit={handleTransfer}>
                <label className={`${styles.field} ${activeDemoField === "transfer-from-demo" ? styles.fieldTyping : ""}`}>
                  <span>Conta de origem <b>*</b></span>
                  <select
                    id="transfer-from-demo"
                    value={fromAccountId}
                    onChange={(event) => {
                      setFromAccountId(event.target.value);

                      if (event.target.value === toAccountId) {
                        setToAccountId("");
                      }
                    }}
                    required
                  >
                    <option value="">Selecione a conta de origem</option>
                    {accounts
                      .filter((account) => account.status === "ACTIVE")
                      .map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.name} — {formatCurrency(account.balance, account.currency)}
                        </option>
                      ))}
                  </select>
                </label>

                <label className={`${styles.field} ${activeDemoField === "transfer-to-demo" ? styles.fieldTyping : ""}`}>
                  <span>Conta de destino <b>*</b></span>
                  <select
                    id="transfer-to-demo"
                    value={toAccountId}
                    onChange={(event) => setToAccountId(event.target.value)}
                    required
                  >
                    <option value="">Selecione a conta de destino</option>
                    {accounts
                      .filter(
                        (account) =>
                          account.status === "ACTIVE" &&
                          account.id !== fromAccountId,
                      )
                      .map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                  </select>
                </label>

                <label className={`${styles.field} ${activeDemoField === "transfer-amount-demo" ? styles.fieldTyping : ""}`}>
                  <span>Valor da transferência (R$) <b>*</b></span>
                  <input
                    id="transfer-amount-demo"
                    type="number"
                    value={transferAmount}
                    onChange={(event) => setTransferAmount(event.target.value)}
                    min="0.01"
                    step="0.01"
                    placeholder="0,00"
                    required
                  />
                </label>

                <label className={`${styles.field} ${activeDemoField === "transfer-description-demo" ? styles.fieldTyping : ""}`}>
                  <span>Descrição (opcional)</span>
                  <textarea
                    id="transfer-description-demo"
                    value={transferDescription}
                    onChange={(event) =>
                      setTransferDescription(event.target.value)
                    }
                    maxLength={2000}
                    rows={3}
                    placeholder="Ex.: Reserva financeira"
                  />
                </label>

                {formError && (
                  <div className={styles.error} role="alert">
                    {formError}
                  </div>
                )}

                <div className={styles.hint}>
                  <Info size={17} />
                  A transferência reduz o saldo da conta de origem e aumenta o saldo da conta de destino. Ela não representa uma receita ou despesa de consumo.
                </div>

                <div className={styles.formActions}>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => navigate("accounts")}
                  >
                    Cancelar
                  </button>

                  <button type="submit" className={styles.primaryButton}>
                    <ArrowLeftRight size={16} />
                    Confirmar transferência
                  </button>
                </div>
              </form>
            </>
          )}
        </main>

        <aside className={styles.explanation}>
          <span className={styles.explanationIcon}>
            <Info size={21} />
          </span>

          <h4>{VIEW_HELP[view].title}</h4>
          <p>{VIEW_HELP[view].description}</p>

          <div className={styles.tip}>
            <CheckCircle2 size={17} />
            <span>
              Experimente preencher os campos, alterar as seleções e executar as ações. A demonstração atualiza os dados na própria tela.
            </span>
          </div>

          {selectedAccount && view === "details" && (
            <div className={styles.selectedAccount}>
              <span>Conta selecionada</span>
              <strong>{selectedAccount.name}</strong>
              <small>{ACCOUNT_TYPE_LABELS[selectedAccount.type]}</small>
            </div>
          )}
        </aside>
      </div>

      <footer className={styles.notice}>
        <Info size={16} />
        Ambiente de demonstração com dados fictícios. Nenhum cadastro ou movimentação real é criado e nenhuma chamada à API é realizada.
      </footer>
    </section>
  );
}
