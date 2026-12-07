"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Receipt,
  X,
} from "@/components/icons";
import styles from "./PlanningTutorialDemo.module.scss";

type Scenario = "installment" | "goal" | "contribution";
type FieldKind = "text" | "number" | "date" | "select" | "textarea";

interface DemoField {
  id: string;
  label: string;
  kind: FieldKind;
  options?: { value: string; label: string }[];
  placeholder?: string;
  maxLength?: number;
}

const ACCOUNTS = [
  { value: "checking", label: "Conta principal" },
  { value: "digital", label: "Conta digital" },
];

const CATEGORIES = [
  { value: "home", label: "Casa e decoração" },
  { value: "electronics", label: "Eletrônicos" },
  { value: "travel", label: "Viagem" },
];

const SCENARIOS: {
  id: Scenario;
  label: string;
  description: string;
}[] = [
  {
    id: "installment",
    label: "Compra parcelada",
    description: "Planeje uma compra e visualize os vencimentos futuros.",
  },
  {
    id: "goal",
    label: "Meta financeira",
    description: "Defina um objetivo, um valor-alvo e acompanhe seu progresso.",
  },
  {
    id: "contribution",
    label: "Registrar aporte",
    description: "Simule um novo aporte e veja o progresso da meta aumentar.",
  },
];

const INITIAL_VALUES: Record<string, string> = {
  title: "",
  totalAmount: "",
  account: "",
  category: "",
  purchaseDate: "",
  firstDueDate: "",
  installmentCount: "",
  planDescription: "",
  name: "",
  targetAmount: "",
  goalDescription: "",
  targetDate: "",
  linkedAccount: "",
  contributionAmount: "",
  contributionDate: "",
  contributionDescription: "",
};

const SAMPLE_VALUES: Record<Scenario, Record<string, string>> = {
  installment: {
    title: "Notebook para trabalho",
    totalAmount: "2399,99",
    account: "checking",
    category: "electronics",
    purchaseDate: "2026-12-06",
    firstDueDate: "2027-01-10",
    installmentCount: "10",
    planDescription: "Compra planejada para substituir o equipamento.",
  },
  goal: {
    name: "Reserva de emergência",
    targetAmount: "10000,00",
    goalDescription: "Construir uma reserva para imprevistos.",
    targetDate: "2027-12-31",
    linkedAccount: "digital",
  },
  contribution: {
    contributionAmount: "750,00",
    contributionDate: "2026-12-06",
    contributionDescription: "Aporte mensal na reserva.",
  },
};

function getFields(scenario: Scenario): DemoField[] {
  if (scenario === "installment") {
    return [
      { id: "title", label: "Descrição da compra", kind: "text", placeholder: "Ex.: Notebook", maxLength: 120 },
      { id: "totalAmount", label: "Valor total da compra (R$)", kind: "text", placeholder: "0,00" },
      { id: "account", label: "Conta", kind: "select", options: ACCOUNTS },
      { id: "category", label: "Categoria de despesa", kind: "select", options: CATEGORIES },
      { id: "purchaseDate", label: "Data da compra", kind: "date" },
      { id: "firstDueDate", label: "Primeiro vencimento", kind: "date" },
      { id: "installmentCount", label: "Quantidade de parcelas (2 a 120)", kind: "select", options: Array.from({ length: 119 }, (_, index) => ({ value: String(index + 2), label: `${index + 2} parcelas` })) },
      { id: "planDescription", label: "Observações", kind: "textarea", placeholder: "Opcional", maxLength: 500 },
    ];
  }

  if (scenario === "goal") {
    return [
      { id: "name", label: "Nome da meta", kind: "text", placeholder: "Ex.: Viagem de férias", maxLength: 100 },
      { id: "targetAmount", label: "Valor-alvo (R$)", kind: "text", placeholder: "0,00" },
      { id: "goalDescription", label: "Descrição", kind: "textarea", placeholder: "Descreva seu objetivo (opcional)", maxLength: 500 },
      { id: "targetDate", label: "Data-alvo", kind: "date" },
      { id: "linkedAccount", label: "Conta vinculada (opcional)", kind: "select", options: [{ value: "", label: "Nenhuma conta vinculada" }, ...ACCOUNTS] },
    ];
  }

  return [
    { id: "contributionAmount", label: "Valor do aporte (R$)", kind: "text", placeholder: "0,00" },
    { id: "contributionDate", label: "Data", kind: "date" },
    { id: "contributionDescription", label: "Descrição", kind: "text", placeholder: "Observação (opcional)", maxLength: 500 },
  ];
}

function parseAmount(value: string): number {
  const normalized = value.replace(/\./g, "").replace(",", ".");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : 0;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function getOptionLabel(field: DemoField, value: string): string {
  return field.options?.find((option) => option.value === value)?.label ?? value;
}

export function PlanningTutorialDemo() {
  const [scenario, setScenario] = useState<Scenario>("installment");
  const [values, setValues] = useState(INITIAL_VALUES);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [activeField, setActiveField] = useState<string | null>(null);
  const [message, setMessage] = useState(
    "Assista ao preenchimento automático ou escolha uma demonstração.",
  );
  const [simulationComplete, setSimulationComplete] = useState(false);
  const animationRunRef = useRef(0);

  const fields = getFields(scenario);
  const sample = SAMPLE_VALUES[scenario];

  useEffect(() => {
    return () => {
      animationRunRef.current += 1;
    };
  }, []);

  function updateValue(id: string, value: string) {
    setValues((current) => ({ ...current, [id]: value }));
    setSimulationComplete(false);
  }

  function stopAnimation() {
    animationRunRef.current += 1;
    setIsAutoPlaying(false);
    setActiveField(null);
    setMessage("Demonstração interrompida. Você pode reiniciá-la quando quiser.");
  }

  function changeScenario(nextScenario: Scenario) {
    animationRunRef.current += 1;
    setScenario(nextScenario);
    setValues(INITIAL_VALUES);
    setIsAutoPlaying(false);
    setActiveField(null);
    setSimulationComplete(false);
    setMessage("Demonstração pronta para começar.");
  }

  async function wait(milliseconds: number, runId: number) {
    await new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds));
    return animationRunRef.current === runId;
  }

  async function runAnimation() {
    const runId = ++animationRunRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delay = reducedMotion ? 0 : 48;

    setValues(INITIAL_VALUES);
    setIsAutoPlaying(true);
    setSimulationComplete(false);
    setMessage("Preenchendo os campos da demonstração...");

    for (const field of fields) {
      if (animationRunRef.current !== runId) return;

      setActiveField(field.id);
      const targetValue = sample[field.id] ?? "";

      const element = document.getElementById(`planning-demo-${field.id}`);
      element?.focus();

      if (field.kind === "select" || field.kind === "date" || reducedMotion) {
        if (!(await wait(reducedMotion ? 0 : 450, runId))) return;
        setValues((current) => ({ ...current, [field.id]: targetValue }));
      } else {
        for (let index = 1; index <= targetValue.length; index += 1) {
          if (animationRunRef.current !== runId) return;
          setValues((current) => ({
            ...current,
            [field.id]: targetValue.slice(0, index),
          }));
          if (!(await wait(delay, runId))) return;
        }
      }

      if (!(await wait(reducedMotion ? 0 : 350, runId))) return;
    }

    if (animationRunRef.current !== runId) return;

    setActiveField(null);
    setIsAutoPlaying(false);
    setSimulationComplete(true);
    setMessage("Preenchimento concluído. Confira a simulação ao lado.");
  }

  function simulateResult() {
    if (isAutoPlaying) return;
    setSimulationComplete(true);
    setMessage(
      scenario === "installment"
        ? "Planejamento simulado. As parcelas ficam previstas, sem movimentar o saldo."
        : scenario === "goal"
          ? "Meta criada na demonstração. O progresso começa em 32,5%."
          : "Aporte simulado. O progresso da meta aumentou.",
    );
  }

  const total = parseAmount(values.totalAmount);
  const count = Number(values.installmentCount);
  const totalCents = Math.round(total * 100);
  const baseCents = Number.isInteger(count) && count >= 2
    ? Math.floor(totalCents / count)
    : 0;
  const remainder = Number.isInteger(count) && count >= 2
    ? totalCents - baseCents * count
    : 0;
  const lastInstallment = baseCents + remainder;

  const targetAmount = parseAmount(values.targetAmount);
  const contributionAmount = parseAmount(values.contributionAmount);
  const initialSaved = 3250;
  const currentSaved = scenario === "contribution" && simulationComplete
    ? initialSaved + contributionAmount
    : initialSaved;
  const goalTarget = scenario === "contribution" ? 10000 : targetAmount;
  const progress = goalTarget > 0
    ? Math.min((currentSaved / goalTarget) * 100, 100)
    : 0;

  return (
    <section className={styles.demo} aria-label="Demonstração de planejamento financeiro">
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>CENTRAL DE AJUDA · DEMONSTRAÇÃO</span>
          <h3>Planejamento e metas financeiras</h3>
          <p>Veja como organizar compromissos e acompanhar seus objetivos.</p>
        </div>
        <span className={styles.demoBadge}>Dados fictícios</span>
      </header>

      <nav className={styles.navigation} aria-label="Etapas da demonstração">
        {SCENARIOS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={scenario === item.id ? styles.navActive : styles.navButton}
            onClick={() => changeScenario(item.id)}
            disabled={isAutoPlaying}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className={styles.contentGrid}>
        <main className={styles.main}>
          <div className={styles.sectionHeader}>
            <h4>{SCENARIOS.find((item) => item.id === scenario)?.label}</h4>
            <p>{SCENARIOS.find((item) => item.id === scenario)?.description}</p>
          </div>

          <div className={styles.form}>
            {fields.map((field) => {
              const value = values[field.id] ?? "";
              const isActive = activeField === field.id;
              const commonProps = {
                id: `planning-demo-${field.id}`,
                value,
                disabled: isAutoPlaying,
                onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
                  updateValue(field.id, event.target.value),
                maxLength: field.maxLength,
              };

              return (
                <label
                  key={field.id}
                  className={`${styles.field} ${isActive ? styles.fieldTyping : ""}`}
                >
                  <span>{field.label}</span>
                  {field.kind === "select" ? (
                    <select {...commonProps}>
                      <option value="">Selecione uma opção</option>
                      {field.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : field.kind === "textarea" ? (
                    <textarea {...commonProps} rows={3} placeholder={field.placeholder} />
                  ) : (
                    <input
                      {...commonProps}
                      type={field.kind === "date" ? "date" : "text"}
                      inputMode={field.kind === "number" ? "numeric" : field.id.toLowerCase().includes("amount") ? "decimal" : "text"}
                      placeholder={field.placeholder}
                    />
                  )}
                </label>
              );
            })}
          </div>

          {scenario === "installment" && (
            <div className={styles.resultCard}>
              <div className={styles.resultHeading}>
                <Receipt size={18} />
                <strong>Prévia do parcelamento</strong>
              </div>
              <div className={styles.resultRow}>
                <span>Valor total</span>
                <strong>{formatCurrency(total)}</strong>
              </div>
              <div className={styles.resultRow}>
                <span>Quantidade</span>
                <strong>{Number.isInteger(count) && count >= 2 ? `${count} parcelas` : "—"}</strong>
              </div>
              <div className={styles.resultRow}>
                <span>Parcelas regulares</span>
                <strong>{baseCents > 0 ? formatCurrency(baseCents / 100) : "—"}</strong>
              </div>
              <div className={styles.resultRow}>
                <span>Última parcela (ajuste de centavos)</span>
                <strong>{baseCents > 0 ? formatCurrency(lastInstallment / 100) : "—"}</strong>
              </div>
              <p className={styles.helperText}>
                A divisão é feita em centavos. Eventual diferença de arredondamento fica na última parcela.
              </p>
            </div>
          )}

          {(scenario === "goal" || scenario === "contribution") && (
            <div className={styles.resultCard}>
              <div className={styles.resultHeading}>
                <CircleDollarSign size={18} />
                <strong>Progresso da meta</strong>
              </div>
              <div className={styles.progressValues}>
                <strong>{formatCurrency(currentSaved)}</strong>
                <span>de {goalTarget > 0 ? formatCurrency(goalTarget) : "—"}</span>
              </div>
              <div
                className={styles.progressTrack}
                role="progressbar"
                aria-valuenow={Math.round(progress)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progresso da meta"
              >
                <span style={{ width: `${progress}%` }} />
              </div>
              <div className={styles.progressFooter}>
                <span>{progress.toFixed(1).replace(".", ",")}% alcançado</span>
                <span>{formatCurrency(Math.max(goalTarget - currentSaved, 0))} restantes</span>
              </div>
              {scenario === "contribution" && simulationComplete && (
                <p className={styles.helperText}>
                  O aporte de {formatCurrency(contributionAmount)} foi somado ao progresso demonstrativo.
                </p>
              )}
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
              {isAutoPlaying ? "Preenchendo..." : "Assistir ao preenchimento"}
            </button>
            {isAutoPlaying ? (
              <button type="button" className={styles.secondaryButton} onClick={stopAnimation}>
                <X size={16} /> Interromper
              </button>
            ) : (
              <button type="button" className={styles.secondaryButton} onClick={simulateResult}>
                <CheckCircle2 size={16} /> Simular resultado
              </button>
            )}
          </div>

          <p className={styles.statusMessage} role="status">{message}</p>
        </main>

        <aside className={styles.sidePanel}>
          <article className={styles.infoCard}>
            <CalendarDays size={20} />
            <strong>Compromissos futuros</strong>
            <p>O planejamento cria parcelas e vencimentos futuros, mas não movimenta o saldo no cadastro.</p>
          </article>
          <article className={styles.infoCard}>
            <CircleDollarSign size={20} />
            <strong>Metas e aportes</strong>
            <p>O progresso considera os aportes registrados e também as transferências vinculadas à meta.</p>
          </article>
          <article className={styles.infoCard}>
            <CheckCircle2 size={20} />
            <strong>Organização financeira</strong>
            <p>Use metas para acompanhar objetivos e compromissos para antecipar despesas futuras.</p>
          </article>
        </aside>
      </div>
    </section>
  );
}
