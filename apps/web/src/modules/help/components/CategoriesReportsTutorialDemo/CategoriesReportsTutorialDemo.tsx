"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./CategoriesReportsTutorialDemo.module.scss";

type CategoryType = "EXPENSE" | "INCOME";
type DemoTab = "categories" | "history";

interface DemoCategory {
  id: number;
  name: string;
  type: CategoryType;
  description: string;
  domain: string;
  color: string;
  icon: string;
  parent: string;
}

interface HistoryItem {
  title: string;
  description: string;
  account: string;
  category: string;
  operation: "TRANSACTION" | "TRANSFER" | "CREDIT_CARD_INVOICE_PAYMENT";
  status: "COMPLETED" | "REVERSED";
  direction: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: number;
  date: string;
}

const INITIAL_CATEGORIES: DemoCategory[] = [
  { id: 1, name: "Moradia", type: "EXPENSE", description: "Despesas da casa", domain: "DOMESTIC", color: "#64748b", icon: "⌂", parent: "" },
  { id: 2, name: "Alimentação", type: "EXPENSE", description: "Mercado e refeições", domain: "DOMESTIC", color: "#16a34a", icon: "食", parent: "Moradia" },
  { id: 3, name: "Saúde", type: "EXPENSE", description: "Cuidados e consultas", domain: "HEALTH", color: "#dc6475", icon: "+", parent: "" },
  { id: 4, name: "Salário", type: "INCOME", description: "Renda mensal", domain: "OTHER", color: "#0d9488", icon: "$", parent: "" },
];

const HISTORY_ITEMS: HistoryItem[] = [
  { title: "Salário mensal", description: "Pagamento de dezembro", account: "Conta principal", category: "Salário", operation: "TRANSACTION", status: "COMPLETED", direction: "INCOME", amount: 5200, date: "06/12/2026" },
  { title: "Compra no supermercado", description: "Compras da semana", account: "Conta principal", category: "Alimentação", operation: "TRANSACTION", status: "COMPLETED", direction: "EXPENSE", amount: 386.4, date: "05/12/2026" },
  { title: "Transferência entre contas", description: "Reserva mensal", account: "Conta principal", category: "", operation: "TRANSFER", status: "COMPLETED", direction: "TRANSFER", amount: 500, date: "04/12/2026" },
  { title: "Pagamento de serviço", description: "Lançamento estornado", account: "Conta digital", category: "Moradia", operation: "TRANSACTION", status: "REVERSED", direction: "EXPENSE", amount: 120, date: "03/12/2026" },
  { title: "Pagamento de fatura", description: "Fatura do cartão", account: "Conta principal", category: "", operation: "CREDIT_CARD_INVOICE_PAYMENT", status: "COMPLETED", direction: "EXPENSE", amount: 850, date: "02/12/2026" },
];

const CATEGORY_FIELDS = [
  "name", "description", "type", "parent", "domain", "color", "icon",
] as const;

const SAMPLE_VALUES: Record<string, string> = {
  name: "Transporte",
  description: "Deslocamentos do dia a dia",
  type: "EXPENSE",
  parent: "",
  domain: "TRANSPORT",
  color: "#2563eb",
  icon: "↗",
};

const DOMAIN_LABELS: Record<string, string> = {
  DOMESTIC: "Doméstico",
  HEALTH: "Saúde",
  TRANSPORT: "Transporte",
  VEHICLES: "Veículos",
  INVESTMENTS: "Investimentos",
  OTHER: "Outros",
};

const OPERATION_LABELS: Record<string, string> = {
  TRANSACTION: "Receitas e despesas",
  TRANSFER: "Transferências",
  CREDIT_CARD_INVOICE_PAYMENT: "Pagamentos de fatura",
};

const MONEY = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function CategoriesReportsTutorialDemo() {
  const [tab, setTab] = useState<DemoTab>("categories");
  const [categoryType, setCategoryType] = useState<CategoryType>("EXPENSE");
  const [values, setValues] = useState<Record<string, string>>({
    name: "",
    description: "",
    type: "EXPENSE",
    parent: "",
    domain: "OTHER",
    color: "#2563eb",
    icon: "•",
  });
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [operation, setOperation] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [playing, setPlaying] = useState(false);
  const [activeField, setActiveField] = useState<string | null>(null);
  const [message, setMessage] = useState("Escolha uma demonstração para começar.");
  const [saved, setSaved] = useState(false);
  const runRef = useRef(0);

  useEffect(() => () => {
    runRef.current += 1;
  }, []);

  const visibleCategories = categories.filter((category) =>
    category.type === categoryType
  );

  const filteredHistory = HISTORY_ITEMS.filter((item) => {
    if (operation !== "ALL" && item.operation !== operation) return false;
    if (status !== "ALL" && item.status !== status) return false;

    const term = search.trim().toLocaleLowerCase("pt-BR");
    return [
      item.title,
      item.description,
      item.account,
      item.category,
    ].some((value) => value.toLocaleLowerCase("pt-BR").includes(term));
  });

  function updateValue(field: string, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setSaved(false);
  }

  function stopAnimation() {
    runRef.current += 1;
    setPlaying(false);
    setActiveField(null);
    setMessage("Demonstração interrompida. Você pode reiniciá-la.");
  }

  function changeTab(next: DemoTab) {
    runRef.current += 1;
    setTab(next);
    setPlaying(false);
    setActiveField(null);
    setMessage("Demonstração pronta para começar.");
  }

  async function wait(ms: number, runId: number) {
    await new Promise<void>((resolve) => window.setTimeout(resolve, ms));
    return runRef.current === runId;
  }

  async function playDemo() {
    const runId = ++runRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delay = reducedMotion ? 0 : 42;

    setPlaying(true);
    setSaved(false);
    setMessage("Preenchendo os campos da demonstração...");

    if (tab === "categories") {
      setValues({ ...SAMPLE_VALUES });
      for (const field of CATEGORY_FIELDS) {
        if (runRef.current !== runId) return;
        setActiveField(field);
        document.getElementById(`categories-demo-${field}`)?.focus();

        const target = SAMPLE_VALUES[field] ?? "";
        if (field === "type" || field === "parent" || field === "domain" ||
            field === "color" || reducedMotion) {
          if (!(await wait(reducedMotion ? 0 : 420, runId))) return;
        } else {
          setValues((current) => ({ ...current, [field]: "" }));
          for (let index = 1; index <= target.length; index += 1) {
            if (runRef.current !== runId) return;
            setValues((current) => ({
              ...current,
              [field]: target.slice(0, index),
            }));
            if (!(await wait(delay, runId))) return;
          }
        }
        if (!(await wait(reducedMotion ? 0 : 250, runId))) return;
      }
    } else {
      setSearch("");
      setOperation("ALL");
      setStatus("ALL");
      for (const [field, value] of [
        ["search", "supermercado"],
        ["operation", "TRANSACTION"],
        ["status", "COMPLETED"],
      ]) {
        if (runRef.current !== runId) return;
        setActiveField(field);
        document.getElementById(`history-demo-${field}`)?.focus();
        if (!(await wait(reducedMotion ? 0 : 700, runId))) return;
        if (field === "search") setSearch(value);
        if (field === "operation") setOperation(value);
        if (field === "status") setStatus(value);
      }
    }

    if (runRef.current !== runId) return;
    setPlaying(false);
    setActiveField(null);
    setMessage("Preenchimento concluído. Confira o resultado da simulação.");
  }

  function saveCategory() {
    if (playing || values.name.trim().length < 2) return;

    const category: DemoCategory = {
      id: editingId ?? Math.max(0, ...categories.map((item) => item.id)) + 1,
      name: values.name.trim(),
      type: categoryType,
      description: values.description.trim(),
      domain: values.domain,
      color: values.color,
      icon: values.icon,
      parent: values.parent,
    };

    setCategories((current) => editingId === null
      ? [...current, category]
      : current.map((item) => item.id === editingId ? category : item));
    setEditingId(null);
    setSaved(true);
    setMessage("Categoria salva na demonstração local. Nenhum dado foi enviado ao sistema.");
  }

  function editCategory(category: DemoCategory) {
    setEditingId(category.id);
    setCategoryType(category.type);
    setValues({
      name: category.name,
      description: category.description,
      type: category.type,
      parent: category.parent,
      domain: category.domain,
      color: category.color,
      icon: category.icon,
    });
    setSaved(false);
    setMessage("Categoria carregada no formulário para edição.");
  }

  function deleteCategory(id: number) {
    setCategories((current) => current.filter((item) => item.id !== id));
    if (editingId === id) setEditingId(null);
    setMessage("Categoria excluída apenas da demonstração local.");
  }

  const totals = HISTORY_ITEMS.reduce((result, item) => {
    if (item.status !== "COMPLETED") return result;
    if (item.direction === "INCOME") result.income += item.amount;
    if (item.direction === "EXPENSE" && item.operation !== "CREDIT_CARD_INVOICE_PAYMENT") result.expense += item.amount;
    if (item.direction === "TRANSFER") result.transfers += item.amount;
    return result;
  }, { income: 0, expense: 0, transfers: 0 });

  return (
    <section className={styles.demo}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>GUIA INTERATIVO</span>
          <h3>Categorias e histórico financeiro</h3>
          <p>Veja como organizar categorias e consultar movimentações.</p>
        </div>
        <span className={styles.demoBadge}>Dados fictícios</span>
      </header>

      <nav className={styles.navigation} aria-label="Demonstrações">
        <button className={tab === "categories" ? styles.navActive : styles.navButton}
          onClick={() => changeTab("categories")} disabled={playing}>
          Categorias
        </button>
        <button className={tab === "history" ? styles.navActive : styles.navButton}
          onClick={() => changeTab("history")} disabled={playing}>
          Histórico financeiro
        </button>
      </nav>

      <div className={styles.contentGrid}>
        <main className={styles.main}>
          {tab === "categories" ? (
            <>
              <div className={styles.sectionHeader}>
                <h4>{editingId === null ? "Cadastrar categoria" : "Editar categoria"}</h4>
                <p>Organize receitas e despesas com categorias e subcategorias.</p>
              </div>

              <div className={styles.typeTabs}>
                <button className={categoryType === "EXPENSE" ? styles.typeActive : styles.typeButton}
                  onClick={() => { setCategoryType("EXPENSE"); updateValue("type", "EXPENSE"); updateValue("parent", ""); }}
                  disabled={playing}>Despesas</button>
                <button className={categoryType === "INCOME" ? styles.typeActive : styles.typeButton}
                  onClick={() => { setCategoryType("INCOME"); updateValue("type", "INCOME"); updateValue("parent", ""); }}
                  disabled={playing}>Receitas</button>
              </div>

              <div className={styles.form}>
                <label className={`${styles.field} ${activeField === "name" ? styles.fieldTyping : ""}`}>
                  <span>Nome da categoria *</span>
                  <input id="categories-demo-name" value={values.name}
                    onChange={(event) => updateValue("name", event.target.value)}
                    placeholder="Ex.: Transporte" maxLength={100} disabled={playing} />
                  <small>Mínimo de 2 e máximo de 100 caracteres.</small>
                </label>

                <label className={`${styles.field} ${activeField === "description" ? styles.fieldTyping : ""}`}>
                  <span>Descrição (opcional)</span>
                  <textarea id="categories-demo-description" value={values.description}
                    onChange={(event) => updateValue("description", event.target.value)}
                    placeholder="Explique a finalidade da categoria" maxLength={500} disabled={playing} />
                </label>

                <label className={`${styles.field} ${activeField === "parent" ? styles.fieldTyping : ""}`}>
                  <span>Categoria principal</span>
                  <select id="categories-demo-parent" value={values.parent}
                    onChange={(event) => updateValue("parent", event.target.value)} disabled={playing}>
                    <option value="">Nenhuma (categoria principal)</option>
                    {visibleCategories.filter((item) => !item.parent && item.id !== editingId)
                      .map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
                  </select>
                  <small>Selecione uma categoria principal do mesmo tipo para criar uma subcategoria.</small>
                </label>

                <label className={`${styles.field} ${activeField === "domain" ? styles.fieldTyping : ""}`}>
                  <span>Domínio financeiro</span>
                  <select id="categories-demo-domain" value={values.domain}
                    onChange={(event) => updateValue("domain", event.target.value)} disabled={playing}>
                    {Object.entries(DOMAIN_LABELS).map(([value, label]) =>
                      <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>

                <div className={styles.inlineFields}>
                  <label className={`${styles.field} ${activeField === "color" ? styles.fieldTyping : ""}`}>
                    <span>Cor</span>
                    <input id="categories-demo-color" type="color" value={values.color}
                      onChange={(event) => updateValue("color", event.target.value)} disabled={playing} />
                  </label>
                  <label className={`${styles.field} ${activeField === "icon" ? styles.fieldTyping : ""}`}>
                    <span>Ícone (símbolo ilustrativo)</span>
                    <input id="categories-demo-icon" value={values.icon}
                      onChange={(event) => updateValue("icon", event.target.value)}
                      maxLength={8} disabled={playing} />
                  </label>
                </div>

                <div className={styles.actions}>
                  <button className={styles.primaryButton} onClick={saveCategory}
                    disabled={playing || values.name.trim().length < 2}>
                    {editingId === null ? "Simular cadastro" : "Simular edição"}
                  </button>
                  {editingId !== null && (
                    <button className={styles.secondaryButton}
                      onClick={() => { setEditingId(null); setValues({ ...SAMPLE_VALUES }); }}>
                      Cancelar edição
                    </button>
                  )}
                </div>
              </div>

              <div className={styles.listPanel}>
                <div className={styles.sectionHeader}>
                  <h4>{categoryType === "EXPENSE" ? "Categorias de despesas" : "Categorias de receitas"}</h4>
                  <p>Selecione uma categoria para editar ou simule sua exclusão.</p>
                </div>
                {visibleCategories.length === 0 ? (
                  <p className={styles.helperText}>Nenhuma categoria nesta demonstração.</p>
                ) : visibleCategories.map((category) => (
                  <div className={styles.categoryRow} key={category.id}>
                    <span className={styles.categorySymbol} style={{ color: category.color, borderColor: category.color }}>
                      {category.icon}
                    </span>
                    <div className={styles.categoryInfo}>
                      <strong>{category.name}</strong>
                      <small>{category.parent ? `Subcategoria de ${category.parent}` : "Categoria principal"} · {DOMAIN_LABELS[category.domain]}</small>
                    </div>
                    <button className={styles.smallButton} onClick={() => editCategory(category)} disabled={playing}>Editar</button>
                    <button className={styles.smallButton} onClick={() => deleteCategory(category.id)} disabled={playing}>Excluir</button>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className={styles.sectionHeader}>
                <h4>Consultar movimentações</h4>
                <p>Pesquise registros e combine os filtros disponíveis no Histórico.</p>
              </div>

              <div className={styles.summary}>
                <div className={styles.summaryCard}>
                  <span>Receitas concluídas</span>
                  <strong>{MONEY.format(totals.income)}</strong>
                </div>
                <div className={styles.summaryCard}>
                  <span>Despesas concluídas</span>
                  <strong>{MONEY.format(totals.expense)}</strong>
                </div>
                <div className={styles.summaryCard}>
                  <span>Transferências concluídas</span>
                  <strong>{MONEY.format(totals.transfers)}</strong>
                </div>
              </div>

              <div className={styles.filters}>
                <label className={`${styles.field} ${activeField === "search" ? styles.fieldTyping : ""}`}>
                  <span>Pesquisar descrição, conta ou categoria</span>
                  <input id="history-demo-search" type="search" value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Digite para pesquisar..." disabled={playing} />
                </label>
                <label className={`${styles.field} ${activeField === "operation" ? styles.fieldTyping : ""}`}>
                  <span>Tipo de operação</span>
                  <select id="history-demo-operation" value={operation}
                    onChange={(event) => setOperation(event.target.value)} disabled={playing}>
                    <option value="ALL">Todas as operações</option>
                    <option value="TRANSACTION">Receitas e despesas</option>
                    <option value="TRANSFER">Transferências</option>
                    <option value="CREDIT_CARD_INVOICE_PAYMENT">Pagamentos de fatura</option>
                  </select>
                </label>
                <label className={`${styles.field} ${activeField === "status" ? styles.fieldTyping : ""}`}>
                  <span>Situação</span>
                  <select id="history-demo-status" value={status}
                    onChange={(event) => setStatus(event.target.value)} disabled={playing}>
                    <option value="ALL">Todas as situações</option>
                    <option value="COMPLETED">Concluídas</option>
                    <option value="REVERSED">Estornadas</option>
                  </select>
                </label>
              </div>

              <div className={styles.historyList}>
                <div className={styles.historyHeading}>
                  <strong>Movimentações encontradas</strong>
                  <span>{filteredHistory.length} registro(s)</span>
                </div>
                {filteredHistory.length === 0 ? (
                  <p className={styles.helperText}>Nenhuma movimentação encontrada. Experimente alterar os filtros.</p>
                ) : filteredHistory.map((item, index) => (
                  <div className={styles.historyRow} key={`${item.title}-${index}`}>
                    <div className={styles.historyMain}>
                      <strong>{item.title}</strong>
                      <small>{item.date} · {item.account}{item.category ? ` · ${item.category}` : ""}</small>
                      <small>{item.description} · {OPERATION_LABELS[item.operation]}</small>
                    </div>
                    <div className={styles.historyValue}>
                      <strong>{MONEY.format(item.amount)}</strong>
                      <span className={item.status === "REVERSED" ? styles.reversed : styles.completed}>
                        {item.status === "REVERSED" ? "Estornada" : "Concluída"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <p className={styles.helperText}>
                Os totais consideram apenas operações concluídas. Pagamentos de fatura não são somados novamente às despesas.
              </p>
            </>
          )}

          <div className={styles.status} role="status">{message}</div>
          {saved && <p className={styles.success}>Alteração aplicada somente nesta demonstração.</p>}
          <div className={styles.actions}>
            <button className={styles.primaryButton} onClick={playDemo} disabled={playing}>
              {playing ? "Demonstração em andamento..." : "Assistir ao preenchimento"}
            </button>
            <button className={styles.secondaryButton} onClick={stopAnimation} disabled={!playing}>
              Interromper
            </button>
          </div>
        </main>

        <aside className={styles.sidebar}>
          <div className={styles.resultCard}>
            <strong>Regras das categorias</strong>
            <ul>
              <li>Receitas e despesas são organizadas separadamente.</li>
              <li>O nome deve ter pelo menos 2 caracteres.</li>
              <li>Descrição é opcional e aceita até 500 caracteres.</li>
              <li>Uma subcategoria pertence a uma categoria principal do mesmo tipo.</li>
              <li>Domínios: doméstico, saúde, transporte, veículos, investimentos e outros.</li>
            </ul>
          </div>
          <div className={styles.notice}>
            <strong>Relatórios ainda não disponíveis</strong>
            <p>O módulo Relatórios não está implementado. Para consultas, utilize o Dashboard, as transações, as contas e o Histórico financeiro.</p>
          </div>
          <div className={styles.resultCard}>
            <strong>Sobre o Histórico</strong>
            <ul>
              <li>Pesquisa por descrição, conta e categoria.</li>
              <li>Filtro por tipo de operação.</li>
              <li>Filtro por situação: concluída ou estornada.</li>
              <li>Transferências mostram as contas de origem e destino na movimentação real.</li>
            </ul>
          </div>
          <p className={styles.helperText}>
            Esta é uma simulação educativa. Cadastro, edição, exclusão e filtros não alteram dados reais nem fazem chamadas à API.
          </p>
        </aside>
      </div>
    </section>
  );
}
