"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Building2, CheckCircle2, Users, X } from "@/components/icons";
import styles from "./SpacesTutorialDemo.module.scss";

type StepId = "create" | "select" | "add" | "access";
type UserMode = "existing" | "new";

interface Field {
  id: string;
  label: string;
  kind: "text" | "email" | "password" | "select";
  options?: { value: string; label: string }[];
  placeholder?: string;
}

const STEPS: { id: StepId; label: string; description: string }[] = [
  {
    id: "create",
    label: "Criar Espaço",
    description: "Dê um nome ao ambiente que organizará os dados financeiros.",
  },
  {
    id: "select",
    label: "Selecionar Espaço",
    description: "Alterne entre os ambientes aos quais sua conta tem acesso.",
  },
  {
    id: "add",
    label: "Adicionar usuários",
    description: "Vincule uma conta existente ou cadastre um novo usuário.",
  },
  {
    id: "access",
    label: "Gerenciar acessos",
    description: "Consulte papéis, status e ações disponíveis para cada usuário.",
  },
];

const INITIAL_VALUES: Record<string, string> = {
  spaceName: "",
  activeSpace: "",
  userMode: "existing",
  availableUser: "",
  role: "MEMBER",
  newName: "",
  newEmail: "",
  newPassword: "",
};

const SAMPLE_VALUES: Record<StepId, Record<string, string>> = {
  create: {
    spaceName: "Oliveira Consultoria",
  },
  select: {
    activeSpace: "business",
  },
  add: {
    userMode: "existing",
    availableUser: "mariana",
    role: "MEMBER",
  },
  access: {},
};

const SPACE_OPTIONS = [
  { value: "home", label: "Casa Oliveira — Uso doméstico" },
  { value: "business", label: "Oliveira Consultoria — Uso empresarial" },
];

const USER_OPTIONS = [
  { value: "mariana", label: "Mariana Costa — mariana@exemplo.com" },
  { value: "carlos", label: "Carlos Souza — carlos@exemplo.com" },
];

const ROLE_OPTIONS = [
  { value: "ADMIN", label: "Administrador" },
  { value: "MEMBER", label: "Membro" },
  { value: "VIEWER", label: "Visualizador" },
];

const ACCESS_USERS = [
  {
    name: "Mariana Costa",
    email: "mariana@exemplo.com",
    role: "MEMBER",
    status: "ACTIVE",
  },
  {
    name: "Carlos Souza",
    email: "carlos@exemplo.com",
    role: "VIEWER",
    status: "BLOCKED",
  },
  {
    name: "Ana Ribeiro",
    email: "ana@exemplo.com",
    role: "ADMIN",
    status: "ACTIVE",
  },
];

function getFields(step: StepId, mode: UserMode): Field[] {
  if (step === "create") {
    return [
      {
        id: "spaceName",
        label: "Nome do Espaço",
        kind: "text",
        placeholder: "Ex.: Minha Empresa",
      },
    ];
  }

  if (step === "select") {
    return [
      {
        id: "activeSpace",
        label: "Selecionar espaço",
        kind: "select",
        options: SPACE_OPTIONS,
      },
    ];
  }

  if (step === "add" && mode === "existing") {
    return [
      {
        id: "availableUser",
        label: "Usuário disponível",
        kind: "select",
        options: USER_OPTIONS,
      },
      {
        id: "role",
        label: "Papel no Espaço",
        kind: "select",
        options: ROLE_OPTIONS,
      },
    ];
  }

  if (step === "add") {
    return [
      {
        id: "newName",
        label: "Nome",
        kind: "text",
        placeholder: "Nome do usuário",
      },
      {
        id: "newEmail",
        label: "E-mail",
        kind: "email",
        placeholder: "usuario@exemplo.com",
      },
      {
        id: "newPassword",
        label: "Senha inicial (mínimo 6 caracteres)",
        kind: "password",
        placeholder: "Senha inicial",
      },
    ];
  }

  return [];
}

function makeSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

export function SpacesTutorialDemo() {
  const [step, setStep] = useState<StepId>("create");
  const [values, setValues] = useState(INITIAL_VALUES);
  const [userMode, setUserMode] = useState<UserMode>("existing");
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [activeField, setActiveField] = useState<string | null>(null);
  const [complete, setComplete] = useState(false);
  const [message, setMessage] = useState(
    "Assista à demonstração ou selecione uma etapa.",
  );

  const runRef = useRef(0);
  const fields = getFields(step, userMode);
  const sample = SAMPLE_VALUES[step];

  useEffect(() => {
    return () => {
      runRef.current += 1;
    };
  }, []);

  function stopAnimation() {
    runRef.current += 1;
    setIsAutoPlaying(false);
    setActiveField(null);
    setMessage(
      "Demonstração interrompida. Você pode reiniciá-la quando quiser.",
    );
  }

  function changeStep(next: StepId) {
    runRef.current += 1;
    setStep(next);
    setValues(INITIAL_VALUES);
    setIsAutoPlaying(false);
    setActiveField(null);
    setComplete(false);
    setMessage("Etapa pronta para demonstrar.");
  }

  function changeMode(next: UserMode) {
    runRef.current += 1;
    setUserMode(next);
    setValues((current) => ({
      ...current,
      userMode: next,
      availableUser: "",
      role: "MEMBER",
      newName: "",
      newEmail: "",
      newPassword: "",
    }));
    setIsAutoPlaying(false);
    setActiveField(null);
    setComplete(false);
    setMessage(
      next === "existing"
        ? "Selecione um usuário já cadastrado."
        : "Preencha os dados do novo usuário.",
    );
  }

  function updateValue(id: string, value: string) {
    setValues((current) => ({ ...current, [id]: value }));
    setComplete(false);
  }

  async function wait(milliseconds: number, runId: number) {
    await new Promise<void>((resolve) =>
      window.setTimeout(resolve, milliseconds),
    );

    return runRef.current === runId;
  }

  async function runAnimation() {
    const runId = ++runRef.current;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const delay = reducedMotion ? 0 : 42;

    setValues((current) => ({
      ...INITIAL_VALUES,
      userMode: current.userMode,
    }));
    setIsAutoPlaying(true);
    setComplete(false);
    setMessage("Preenchendo os dados da demonstração...");

    for (const field of fields) {
      if (runRef.current !== runId) return;

      setActiveField(field.id);

      const target = sample[field.id] ?? "";
      document.getElementById(`spaces-demo-${field.id}`)?.focus();

      if (field.kind === "select" || reducedMotion) {
        if (!(await wait(reducedMotion ? 0 : 420, runId))) return;
        setValues((current) => ({
          ...current,
          [field.id]: target,
        }));
      } else {
        for (let index = 1; index <= target.length; index += 1) {
          if (runRef.current !== runId) return;

          setValues((current) => ({
            ...current,
            [field.id]: target.slice(0, index),
          }));

          if (!(await wait(delay, runId))) return;
        }
      }

      if (!(await wait(reducedMotion ? 0 : 300, runId))) return;
    }

    if (runRef.current !== runId) return;

    setActiveField(null);
    setIsAutoPlaying(false);
    setComplete(true);
    setMessage("Demonstração concluída. Confira o resumo ao lado.");
  }

  const selectedSpace = SPACE_OPTIONS.find(
    (option) => option.value === values.activeSpace,
  );

  const selectedUser = USER_OPTIONS.find(
    (option) => option.value === values.availableUser,
  );

  const roleLabel =
    ROLE_OPTIONS.find((option) => option.value === values.role)?.label ??
    "Membro";

  return (
    <section
      className={styles.demo}
      aria-label="Demonstração de gestão de Espaços e usuários"
    >
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>DEMONSTRAÇÃO INTERATIVA</span>
          <h3>Gestão de Espaços e usuários</h3>
          <p>
            Exemplo fictício, sem salvar dados ou realizar operações no
            sistema.
          </p>
        </div>

        <span className={styles.badge}>Simulação</span>
      </header>

      <nav className={styles.navigation} aria-label="Etapas da demonstração">
        {STEPS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className={
              step === item.id ? styles.navActive : styles.navButton
            }
            onClick={() => changeStep(item.id)}
            disabled={isAutoPlaying}
          >
            <span>{index + 1}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className={styles.contentGrid}>
        <div className={styles.main}>
          <div className={styles.sectionHeader}>
            <h4>{STEPS.find((item) => item.id === step)?.label}</h4>
            <p>{STEPS.find((item) => item.id === step)?.description}</p>
          </div>

          {step === "add" && (
            <div className={styles.modeSwitch} aria-label="Tipo de inclusão">
              <button
                type="button"
                className={
                  userMode === "existing"
                    ? styles.modeActive
                    : styles.modeButton
                }
                onClick={() => changeMode("existing")}
                disabled={isAutoPlaying}
              >
                Usuário existente
              </button>

              <button
                type="button"
                className={
                  userMode === "new"
                    ? styles.modeActive
                    : styles.modeButton
                }
                onClick={() => changeMode("new")}
                disabled={isAutoPlaying}
              >
                Criar novo usuário
              </button>
            </div>
          )}

          {step === "access" ? (
            <div className={styles.accessList}>
              {ACCESS_USERS.map((user) => (
                <div className={styles.userRow} key={user.email}>
                  <div className={styles.userIdentity}>
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                  </div>

                  <div className={styles.userMeta}>
                    <span>
                      {
                        ROLE_OPTIONS.find(
                          (role) => role.value === user.role,
                        )?.label
                      }
                    </span>

                    <span
                      className={
                        user.status === "ACTIVE"
                          ? styles.statusActive
                          : styles.statusBlocked
                      }
                    >
                      {user.status === "ACTIVE" ? "Ativo" : "Bloqueado"}
                    </span>
                  </div>
                </div>
              ))}

              <p className={styles.helperText}>
                O Proprietário não pode ter seu papel alterado, ser bloqueado
                ou removido. Somente ele pode remover outros usuários.
              </p>
            </div>
          ) : (
            <div className={styles.form}>
              {fields.map((field) => (
                <label
                  key={field.id}
                  className={`${styles.field} ${
                    activeField === field.id ? styles.fieldTyping : ""
                  }`}
                >
                  <span>{field.label}</span>

                  {field.kind === "select" ? (
                    <select
                      id={`spaces-demo-${field.id}`}
                      value={values[field.id]}
                      onChange={(event) =>
                        updateValue(field.id, event.target.value)
                      }
                      disabled={isAutoPlaying}
                    >
                      <option value="">Selecione</option>

                      {field.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`spaces-demo-${field.id}`}
                      type={field.kind}
                      value={values[field.id]}
                      onChange={(event) =>
                        updateValue(field.id, event.target.value)
                      }
                      placeholder={field.placeholder}
                      minLength={field.kind === "password" ? 6 : undefined}
                      disabled={isAutoPlaying}
                    />
                  )}
                </label>
              ))}

              {step === "create" && (
                <p className={styles.helperText}>
                  O identificador é gerado automaticamente a partir do nome:{" "}
                  <strong>{makeSlug(values.spaceName) || "—"}</strong>
                </p>
              )}

              {step === "add" && userMode === "new" && (
                <p className={styles.helperText}>
                  O novo usuário já fica vinculado a este Espaço. Não é
                  necessário adicioná-lo novamente pela lista de usuários
                  disponíveis.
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
              {complete
                ? "Reiniciar demonstração"
                : "Iniciar demonstração"}
              <ArrowRight size={16} aria-hidden="true" />
            </button>

            {isAutoPlaying && (
              <button
                type="button"
                className={styles.stopButton}
                onClick={stopAnimation}
              >
                <X size={16} aria-hidden="true" />
                Interromper
              </button>
            )}
          </div>

          <p className={styles.message} role="status">
            {message}
          </p>
        </div>

        <aside className={styles.preview}>
          <div className={styles.previewHeading}>
            {step === "add" || step === "access" ? (
              <Users size={18} />
            ) : (
              <Building2 size={18} />
            )}
            <strong>Resumo da simulação</strong>
          </div>

          {step === "create" && (
            <>
              <div className={styles.previewCard}>
                <span>Novo Espaço</span>
                <strong>{values.spaceName || "Nome do Espaço"}</strong>
                <small>
                  Identificador:{" "}
                  {makeSlug(values.spaceName) || "aguardando nome"}
                </small>
              </div>

              <p className={styles.helperText}>
                O Espaço pode representar uma casa, uma família, uma empresa
                ou uma equipe. O cadastro real solicita o nome do Espaço.
              </p>
            </>
          )}

          {step === "select" && (
            <>
              <div className={styles.previewCard}>
                <span>Ambiente selecionado</span>
                <strong>
                  {selectedSpace?.label ?? "Selecione um Espaço"}
                </strong>
                <small>
                  Os dados exibidos passam a pertencer ao contexto ativo.
                </small>
              </div>

              <div className={styles.spaceExamples}>
                <span>Exemplos de ambientes</span>
                {SPACE_OPTIONS.map((space) => (
                  <div key={space.value}>{space.label}</div>
                ))}
              </div>
            </>
          )}

          {step === "add" && (
            <>
              <div className={styles.previewCard}>
                <span>
                  {userMode === "existing"
                    ? "Usuário selecionado"
                    : "Novo cadastro"}
                </span>
                <strong>
                  {userMode === "existing"
                    ? selectedUser?.label ?? "Aguardando seleção"
                    : values.newName || "Nome do usuário"}
                </strong>
                <small>
                  Papel:{" "}
                  {userMode === "existing"
                    ? roleLabel
                    : "Definido no cadastro"}
                </small>
              </div>

              <p className={styles.helperText}>
                Papéis disponíveis para inclusão: Administrador, Membro e
                Visualizador. Proprietário não é uma opção de inclusão.
              </p>
            </>
          )}

          {step === "access" && (
            <>
              <div className={styles.previewCard}>
                <span>Participantes no exemplo</span>
                <strong>3 usuários</strong>
                <small>Ativos e bloqueados aparecem na relação.</small>
              </div>

              <p className={styles.helperText}>
                Usuários bloqueados continuam ocupando vaga. A remoção libera
                a capacidade do Espaço.
              </p>
            </>
          )}

          {complete && (
            <div className={styles.completed}>
              <CheckCircle2 size={17} />
              Etapa demonstrada
            </div>
          )}
        </aside>
      </div>

      <footer className={styles.footerNote}>
        <strong>Importante:</strong> a disponibilidade de gerenciamento
        depende do papel do usuário, da origem do Espaço e das condições do
        plano. O servidor valida as permissões em cada operação.
      </footer>
    </section>
  );
}
