"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  CircleDollarSign,
  CreditCard,
  ArrowRight,
  Receipt,
  CalendarDays,
  X,
} from "@/components/icons";
import styles from "./TransactionsTutorialDemo.module.scss";

type Scenario = "income" | "common" | "recurring" | "installment";
type FieldKind = "text" | "number" | "date" | "select" | "textarea";

interface DemoField {
  id: string;
  label: string;
  kind: FieldKind;
  value: string;
  options?: { value: string; label: string }[];
  placeholder?: string;
}

const ACCOUNTS = [
  { value: "checking", label: "Conta principal" },
  { value: "digital", label: "Conta digital" },
  { value: "cash", label: "Dinheiro em carteira" },
];

const CATEGORIES = [
  { value: "salary", label: "Salário" },
  { value: "food", label: "Alimentação" },
  { value: "housing", label: "Moradia" },
  { value: "health", label: "Saúde" },
  { value: "transport", label: "Transporte" },
];

const PAYMENT_METHODS = [
  { value: "PIX", label: "Pix" },
  { value: "CASH", label: "Dinheiro" },
  { value: "BANK_SLIP", label: "Boleto" },
  { value: "DEBIT_CARD", label: "Cartão de débito" },
];

const SCENARIOS: {
  id: Scenario;
  label: string;
  description: string;
}[] = [
  {
    id: "income",
    label: "Receita",
    description: "Registre um valor recebido e atualize o saldo da conta.",
  },
  {
    id: "common",
    label: "Despesa comum",
    description: "Registre uma saída e atualize o saldo da conta.",
  },
  {
    id: "recurring",
    label: "Conta recorrente",
    description: "Planeje um compromisso mensal sem movimentar o saldo.",
  },
  {
    id: "installment",
    label: "Compra parcelada",
    description: "Planeje parcelas por boleto/carnê ou cartão de crédito.",
  },
];

const INITIAL_VALUES: Record<string, string> = {
  title: "",
  amount: "",
  date: "2026-12-06",
  account: "",
  paymentMethod: "",
  category: "",
  description: "",
  dueDay: "",
  installmentMethod: "BANK_ACCOUNT",
  firstDueDate: "2027-01-10",
  installmentCount: "",
  creditCard: "",
};

function getFields(
  scenario: Scenario,
  values: Record<string, string>,
): DemoField[] {
  const fields: DemoField[] = [
    {
      id: "title",
      label: "Descrição",
      kind: "text",
      value: values.title,
      placeholder: "Ex.: Salário",
    },
    {
      id: "amount",
      label:
        scenario === "income"
          ? "Valor recebido (R$)"
          : scenario === "installment"
            ? "Valor total da compra (R$)"
            : "Valor da despesa (R$)",
      kind: "text",
      value: values.amount,
      placeholder: "Ex.: 2500,00",
    },
    {
      id: "date",
      label:
        scenario === "income"
          ? "Data do recebimento"
          : scenario === "installment"
            ? "Data da compra"
            : "Data da despesa",
      kind: "date",
      value: values.date,
    },
  ];

  if (
    scenario === "income" ||
    scenario === "common" ||
    scenario === "recurring" ||
    (scenario === "installment" &&
      values.installmentMethod === "BANK_ACCOUNT")
  ) {
    fields.push({
      id: "account",
      label: "Conta",
      kind: "select",
      value: values.account,
      options: ACCOUNTS,
    });
  }

  if (scenario === "income" || scenario === "common") {
    fields.push({
      id: "paymentMethod",
      label:
        scenario === "income"
          ? "Forma de recebimento"
          : "Forma de pagamento",
      kind: "select",
      value: values.paymentMethod,
      options: PAYMENT_METHODS,
    });
  }

  if (scenario === "installment") {
    fields.push({
      id: "installmentMethod",
      label: "Modalidade da compra parcelada",
      kind: "select",
      value: values.installmentMethod,
      options: [
        { value: "BANK_ACCOUNT", label: "Boleto / carnê" },
        { value: "CREDIT_CARD", label: "Cartão de crédito" },
      ],
    });

    if (values.installmentMethod === "CREDIT_CARD") {
      fields.push({
        id: "creditCard",
        label: "Cartão de crédito",
        kind: "select",
        value: values.creditCard,
        options: [
          { value: "card-1", label: "Cartão principal •••• 1234" },
          { value: "card-2", label: "Cartão secundário •••• 5678" },
        ],
      });
    } else {
      fields.push({
        id: "firstDueDate",
        label: "Primeiro vencimento",
        kind: "date",
        value: values.firstDueDate,
      });
    }

    fields.push({
      id: "installmentCount",
      label:
        values.installmentMethod === "CREDIT_CARD"
          ? "Quantidade de parcelas (1 a 120)"
          : "Quantidade de parcelas (2 a 120)",
      kind: "number",
      value: values.installmentCount,
    });
  }

  fields.push({
    id: "category",
    label: "Categoria",
    kind: "select",
    value: values.category,
    options:
      scenario === "income"
        ? [
            { value: "salary", label: "Salário" },
            { value: "other-income", label: "Outras receitas" },
          ]
        : CATEGORIES.filter((item) => item.value !== "salary"),
  });

  if (scenario === "recurring") {
    fields.push({
      id: "dueDay",
      label: "Dia do vencimento mensal",
      kind: "number",
      value: values.dueDay,
    });
  }

  fields.push({
    id: "description",
    label: "Observações",
    kind: "textarea",
    value: values.description,
    placeholder: "Informações adicionais (opcional)",
  });

  return fields;
}

export function TransactionsTutorialDemo() {
  const [scenario, setScenario] = useState<Scenario>("income");
  const [values, setValues] = useState(INITIAL_VALUES);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [activeDemoField, setActiveDemoField] = useState<string | null>(null);
  const [message, setMessage] = useState(
    "Escolha uma demonstração ou assista ao preenchimento automático.",
  );
  const [reviewed, setReviewed] = useState(false);
  const animationRunRef = useRef(0);

  const fields = getFields(scenario, values);

  useEffect(() => {
    return () => {
      animationRunRef.current += 1;
    };
  }, []);

  function stopAnimation() {
    animationRunRef.current += 1;
    setIsAutoPlaying(false);
    setActiveDemoField(null);
    setMessage("Demonstração interrompida. Você pode reiniciá-la quando quiser.");
  }

  function changeScenario(nextScenario: Scenario) {
    animationRunRef.current += 1;
    setScenario(nextScenario);
    setValues({
      ...INITIAL_VALUES,
      date: "2026-12-06",
    });
    setIsAutoPlaying(false);
    setActiveDemoField(null);
    setReviewed(false);
    setMessage("Demonstração pronta para começar.");
  }

  function updateValue(id: string, value: string) {
    setValues((current) => ({ ...current, [id]: value }));
    setReviewed(false);
  }

  async function runAnimation() {
    const runId = ++animationRunRef.current;
    const currentFields = getFields(scenario, values);
    const isCurrentRun = () => animationRunRef.current === runId;

    const wait = (duration: number) =>
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, duration);
      });

    const examples: Record<string, string> = {
      title:
        scenario === "income"
          ? "Salário"
          : scenario === "common"
            ? "Supermercado"
            : scenario === "recurring"
              ? "Aluguel"
              : "Eletrodoméstico",
      amount:
        scenario === "income"
          ? "2500,00"
          : scenario === "common"
            ? "150,00"
            : scenario === "recurring"
              ? "1200,00"
              : "1800,00",
      date: "2026-12-06",
      account: "checking",
      paymentMethod: scenario === "income" ? "PIX" : "DEBIT_CARD",
      category:
        scenario === "income"
          ? "salary"
          : scenario === "recurring"
            ? "housing"
            : scenario === "installment"
              ? "housing"
              : "food",
      description:
        scenario === "income"
          ? "Crédito mensal do salário"
          : scenario === "common"
            ? "Compras da semana"
            : scenario === "recurring"
              ? "Compromisso mensal da residência"
              : "Compra demonstrativa para planejamento",
      dueDay: "10",
      installmentMethod: values.installmentMethod,
      firstDueDate: "2027-01-10",
      installmentCount:
        values.installmentMethod === "CREDIT_CARD" ? "6" : "12",
      creditCard: "card-1",
    };

    setValues(INITIAL_VALUES);
    setIsAutoPlaying(true);
    setActiveDemoField(null);
    setReviewed(false);
    setMessage("Preparando o preenchimento demonstrativo...");

    await wait(500);

    for (const field of currentFields) {
      if (!isCurrentRun()) return;

      const value = examples[field.id] ?? "";
      setActiveDemoField(field.id);
      setMessage(`Preenchendo: ${field.label}`);

      if (field.kind === "select" || field.kind === "date") {
        await wait(650);
        if (!isCurrentRun()) return;
        setValues((current) => ({ ...current, [field.id]: value }));
      } else {
        for (let index = 1; index <= value.length; index += 1) {
          if (!isCurrentRun()) return;
          setValues((current) => ({
            ...current,
            [field.id]: value.slice(0, index),
          }));
          await wait(75);
        }
      }

      await wait(300);
    }

    if (isCurrentRun()) {
      setActiveDemoField(null);
      setIsAutoPlaying(false);
      setMessage(
        scenario === "recurring"
          ? "Preenchimento concluído. Esta recorrência será planejada sem movimentar o saldo."
          : scenario === "installment"
            ? "Preenchimento concluído. Confira o planejamento das parcelas antes de continuar."
            : "Preenchimento concluído. Confira os dados antes de salvar o lançamento.",
      );
    }
  }

  function reviewDemo() {
    setReviewed(true);
    setMessage(
      scenario === "recurring"
        ? "Revisão demonstrativa: o compromisso foi planejado. Cada pagamento deverá ser confirmado posteriormente."
        : scenario === "installment"
          ? "Revisão demonstrativa: as parcelas foram preparadas para acompanhamento. Nenhuma compra foi registrada."
          : "Revisão demonstrativa concluída. Nenhuma movimentação foi salva no sistema.",
    );
  }

  const installmentAmount = (() => {
    const total = Number(values.amount.replace(",", "."));
    const count = Number(values.installmentCount);

    if (!Number.isFinite(total) || total <= 0 || !Number.isInteger(count) || count <= 0) {
      return "";
    }

    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(total / count);
  })();

  return (
    <section className={styles.demo} aria-label="Demonstração de receitas e despesas">
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>APRENDA NA PRÁTICA</span>
          <h3>Simulador de receitas e despesas</h3>
          <p>
            Veja como preencher os lançamentos e planejar compromissos
            financeiros no CCPF.
          </p>
        </div>
        <span className={styles.demoBadge}>Modo demonstrativo</span>
      </header>

      <nav className={styles.navigation} aria-label="Tipos de lançamento">
        {SCENARIOS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={scenario === item.id ? styles.navActive : styles.navButton}
            onClick={() => changeScenario(item.id)}
            disabled={isAutoPlaying}
          >
            {item.id === "income" ? (
              <CircleDollarSign size={16} />
            ) : item.id === "installment" ? (
              <CreditCard size={16} />
            ) : item.id === "recurring" ? (
              <CalendarDays size={16} />
            ) : (
              <Receipt size={16} />
            )}
            {item.label}
          </button>
        ))}
      </nav>

      <div className={styles.contentGrid}>
        <div className={styles.main}>
          <div className={styles.sectionHeader}>
            <div>
              <h4>
                {SCENARIOS.find((item) => item.id === scenario)?.label}
              </h4>
              <p>
                {SCENARIOS.find((item) => item.id === scenario)?.description}
              </p>
            </div>
          </div>

          <div className={styles.form}>
            {fields.map((field) => (
              <label
                key={field.id}
                className={`${styles.field} ${activeDemoField === field.id ? styles.fieldTyping : ""}`}
                htmlFor={`transaction-demo-${field.id}`}
              >
                <span>{field.label}</span>
                {field.kind === "select" ? (
                  <select
                    id={`transaction-demo-${field.id}`}
                    value={values[field.id]}
                    onChange={(event) => updateValue(field.id, event.target.value)}
                    disabled={isAutoPlaying}
                  >
                    <option value="">Selecione uma opção</option>
                    {field.options?.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : field.kind === "textarea" ? (
                  <textarea
                    id={`transaction-demo-${field.id}`}
                    value={values[field.id]}
                    onChange={(event) => updateValue(field.id, event.target.value)}
                    placeholder={field.placeholder}
                    rows={2}
                    disabled={isAutoPlaying}
                  />
                ) : (
                  <input
                    id={`transaction-demo-${field.id}`}
                    type={field.kind === "text" ? "text" : field.kind}
                    value={values[field.id]}
                    onChange={(event) => updateValue(field.id, event.target.value)}
                    placeholder={field.placeholder}
                    disabled={isAutoPlaying}
                  />
                )}
              </label>
            ))}

            {scenario === "recurring" && (
              <p className={styles.notice}>
                <Receipt size={16} />
                O cadastro cria um compromisso mensal. Ele não movimenta o
                saldo: cada pagamento deve ser confirmado na área de contas
                recorrentes.
              </p>
            )}

            {scenario === "installment" && installmentAmount && (
              <div className={styles.installmentPreview}>
                <span>Valor estimado de cada parcela</span>
                <strong>{installmentAmount}</strong>
              </div>
            )}

            <div className={styles.actions}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={runAnimation}
                disabled={isAutoPlaying}
              >
                <ArrowRight size={16} />
                Assistir ao preenchimento
              </button>
              {isAutoPlaying && (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={stopAnimation}
                >
                  <X size={15} />
                  Interromper
                </button>
              )}
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={reviewDemo}
                disabled={isAutoPlaying}
              >
                <CheckCircle2 size={16} />
                Conferir demonstração
              </button>
            </div>
          </div>
        </div>

        <aside className={styles.sidePanel}>
          <div className={styles.infoCard}>
            <span className={styles.eyebrow}>ETAPA ATUAL</span>
            <strong>
              {isAutoPlaying
                ? "Preenchendo formulário"
                : reviewed
                  ? "Revisão concluída"
                  : "Demonstração"}
            </strong>
            <p>{message}</p>
            {reviewed && <CheckCircle2 size={22} />}
          </div>

          <div className={styles.infoCard}>
            <span className={styles.eyebrow}>LEMBRE-SE</span>
            <strong>Dados de exemplo</strong>
            <p>
              Este simulador não acessa suas contas, não envia informações
              e não grava receitas, despesas ou pagamentos.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
