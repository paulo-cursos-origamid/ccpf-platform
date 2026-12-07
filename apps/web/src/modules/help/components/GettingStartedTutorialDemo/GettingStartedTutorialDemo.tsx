"use client";

import { useEffect, useRef, useState } from "react";

import {
  ArrowLeftRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Info,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  Receipt,
  Settings,
  Sun,
  Tags,
  User,
  Users,
  Wallet,
} from "@/components/icons";

import styles from "./GettingStartedTutorialDemo.module.scss";

type DemoScreen = "login" | "workspace";
type OnboardingStage = "register" | "email" | "verified" | "login" | "company" | "invoice" | "payment" | "approved";

const workspaces = [
  { id: "family", name: "Família Oliveira", role: "Proprietário", initials: "FO" },
  { id: "personal", name: "Pessoal", role: "Administrador", initials: "PE" },
  { id: "shared", name: "Casa de praia", role: "Membro", initials: "CP" },
];

const navigation = [
  {
    title: "Principal",
    items: [
      { label: "Dashboard", icon: LayoutDashboard },
      { label: "Ajuda", icon: Info },
    ],
  },
  {
    title: "Financeiro",
    items: [
      { label: "Contas", icon: Wallet },
      { label: "Cartões de crédito", icon: CreditCard },
      { label: "Contas a pagar e receber", icon: Calendar },
      { label: "Categorias", icon: Tags },
      { label: "Transações", icon: ArrowLeftRight },
      { label: "Histórico", icon: Receipt },
    ],
  },
  {
    title: "Administração",
    items: [
      { label: "Usuários", icon: Users },
      { label: "Configurações", icon: Settings },
    ],
  },
];

export function GettingStartedTutorialDemo() {
  const [screen, setScreen] = useState<DemoScreen>("login");
  const [stage, setStage] = useState<OnboardingStage>("register");
  const [plan, setPlan] = useState<"free" | "paid">("free");
  const [paymentMethod, setPaymentMethod] = useState<"PIX" | "BOLETO">("PIX");
  const [selectedWorkspace, setSelectedWorkspace] = useState("family");
  const [activePage, setActivePage] = useState("Dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [activeDemoField, setActiveDemoField] = useState<string | null>(null);
  const [animationMessage, setAnimationMessage] = useState("");
  const [fullNameValue, setFullNameValue] = useState("");
  const [emailValue, setEmailValue] = useState("");
  const [passwordValue, setPasswordValue] = useState("");
  const [workspaceNameValue, setWorkspaceNameValue] = useState("");
  const animationRunRef = useRef(0);

  useEffect(() => {
    return () => {
      animationRunRef.current += 1;
    };
  }, []);

  const workspace =
    workspaces.find((item) => item.id === selectedWorkspace) ?? workspaces[0];

  function enterDemo() {
    setScreen("workspace");
    setActivePage("Dashboard");
  }

  function goBack() {
    const previous: Record<OnboardingStage, OnboardingStage | null> = {
      register: null,
      email: "register",
      verified: "email",
      login: "verified",
      company: "login",
      invoice: "company",
      payment: "invoice",
      approved: "payment",
    };
    const destination = previous[stage];
    if (destination) setStage(destination);
  }

  function stopTypingAnimation() {
    animationRunRef.current += 1;
    setIsAutoPlaying(false);
    setActiveDemoField(null);
    setAnimationMessage("");
  }

  async function runTypingAnimation() {
    const runId = ++animationRunRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const wait = (duration: number) =>
      new Promise<void>((resolve) => {
        window.setTimeout(
          resolve,
          reducedMotion ? Math.max(60, Math.round(duration * 0.5)) : duration,
        );
      });

    const isCurrentRun = () => animationRunRef.current === runId;

    const typeValue = async (
      fieldId: string,
      label: string,
      value: string,
      update: (nextValue: string) => void,
    ) => {
      if (!isCurrentRun()) return false;

      setActiveDemoField(fieldId);
      setAnimationMessage(`Preenchendo: ${label}`);

      for (let index = 1; index <= value.length; index += 1) {
        if (!isCurrentRun()) return false;
        update(value.slice(0, index));
        await wait(95);
      }

      await wait(350);
      return isCurrentRun();
    };

    const pauseAtStage = async (
      nextStage: OnboardingStage,
      message: string,
    ) => {
      if (!isCurrentRun()) return false;

      setActiveDemoField(null);
      setStage(nextStage);
      setAnimationMessage(message);
      await wait(1100);

      return isCurrentRun();
    };

    setIsAutoPlaying(true);
    setScreen("login");
    setStage("register");
    setActivePage("Dashboard");
    setMenuOpen(false);
    setWorkspaceMenuOpen(false);

    setFullNameValue("");
    setEmailValue("");
    setPasswordValue("");
    setWorkspaceNameValue("");
    setPaymentMethod("PIX");

    setAnimationMessage("Preparando o cadastro demonstrativo...");
    await wait(650);

    // Cadastro: os valores aparecem progressivamente nos campos visuais.
    if (!(await typeValue("register-name", "Nome completo", "Maria Oliveira", setFullNameValue))) return;
    if (!(await typeValue("register-email", "E-mail", "maria@exemplo.com", setEmailValue))) return;
    if (!(await typeValue("register-password", "Senha", "Maria@2026", setPasswordValue))) return;

    setActiveDemoField(null);
    setAnimationMessage("Concluindo o cadastro fictício...");
    await wait(800);

    // Confirmação do endereço de e-mail.
    if (!(await pauseAtStage("email", "Abrindo a caixa de entrada fictícia..."))) return;
    if (!(await pauseAtStage("verified", "Simulando o clique no link de confirmação..."))) return;
    if (!(await pauseAtStage("login", "E-mail confirmado. Seguindo para o login..."))) return;

    // Login: o preenchimento é demonstrado novamente.
    setEmailValue("");
    setPasswordValue("");

    if (!(await typeValue("login-email", "E-mail de acesso", "maria@exemplo.com", setEmailValue))) return;
    if (!(await typeValue("login-password", "Senha de acesso", "Maria@2026", setPasswordValue))) return;

    setActiveDemoField(null);
    setAnimationMessage("Validando o acesso demonstrativo...");
    await wait(800);

    // Confirmação do espaço provisionado durante o cadastro.
    if (!(await pauseAtStage("company", "Login concluído. Confirmando o espaço inicial..."))) return;
    if (!(await typeValue("company-name", "Nome do espaço", "Família Oliveira", setWorkspaceNameValue))) return;

    // Plano pago percorre a cobrança e a confirmação administrativa fictícia.
    if (plan === "paid") {
      if (!(await pauseAtStage("invoice", "Plano pago selecionado. Apresentando a fatura..."))) return;

      setActiveDemoField("payment-method");
      setAnimationMessage("Selecionando Pix como forma de pagamento...");
      await wait(850);

      if (!isCurrentRun()) return;

      setPaymentMethod("PIX");

      if (!(await pauseAtStage("payment", "Pix demonstrativo gerado. Aguardando confirmação..."))) return;
      if (!(await pauseAtStage("approved", "Simulando a confirmação administrativa do pagamento..."))) return;
    }

    if (!isCurrentRun()) return;

    setScreen("workspace");
    setActivePage("Dashboard");
    setActiveDemoField(null);
    setIsAutoPlaying(false);
    setAnimationMessage(
      plan === "free"
        ? "Fluxo concluído: acesso Free / Trial liberado após confirmar o espaço."
        : "Fluxo concluído: pagamento confirmado na simulação e acesso liberado.",
    );
  }

  return (
    <section
      className={styles.demo}
      aria-label="Demonstração interativa dos primeiros passos no CCPF"
    >
      <header className={styles.demoHeader}>
        <div>
          <span className={styles.eyebrow}>DEMONSTRAÇÃO INTERATIVA</span>
          <h3>Conhecendo o CCPF</h3>
          <p>Simule o acesso e explore a estrutura do ambiente financeiro.</p>
        </div>
        <span className={styles.demoBadge}>Ambiente fictício</span>
      </header>

      <div className={styles.stepBar}>
        <span className={styles.progressLabel}>
          {screen === "workspace" ? "Etapa final — Ambiente e navegação" : "Cadastro e primeiro acesso"}
        </span>
        <div className={styles.progressTrack}>
          <span
            style={{
              width: `${screen === "workspace" ? 100 : ((["register", "email", "verified", "login", "company", "invoice", "payment", "approved"].indexOf(stage) + 1) / 8) * 100}%`,
            }}
          />
        </div>
      </div>

      <div className={styles.animationControls} aria-label="Demonstração automática do fluxo completo">
        <button
          type="button"
          className={styles.primaryButton}
          disabled={isAutoPlaying}
          onClick={() => void runTypingAnimation()}
        >
          Assistir ao fluxo completo
        </button>

        {isAutoPlaying && (
          <button
            type="button"
            className={styles.backButton}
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

      {screen === "login" ? (
        <div className={styles.loginStage}>
          <div className={styles.loginCard}>
            <div className={styles.brand}>
              <span className={styles.brandMark}>C</span>
              <strong>CCPF</strong>
            </div>

            <div className={styles.loginHeading}>
              <h4>
                {stage === "register" ? "Crie sua conta" :
                  stage === "email" ? "Verifique seu e-mail" :
                  stage === "verified" ? "E-mail verificado!" :
                  stage === "login" ? "Bem-vindo de volta!" :
                  stage === "company" ? "Confirme o nome da sua empresa" :
                  stage === "invoice" ? "Fatura do plano" :
                  stage === "payment" ? "Pagamento criado" : "Pagamento confirmado!"}
              </h4>
              <p>
                {stage === "register" ? "Escolha seu plano e conclua o cadastro para começar." :
                  stage === "email" ? "Confira a caixa de entrada fictícia e localize a mensagem do CCPF." :
                  stage === "verified" ? "Sua conta foi confirmada. Agora você pode acessar o CCPF." :
                  stage === "login" ? "Entre na sua conta para continuar a configuração inicial." :
                  stage === "company" ? "Seu primeiro espaço já foi criado. Confirme o nome para continuar." :
                  stage === "invoice" ? "Confira a cobrança demonstrativa e escolha uma forma de pagamento." :
                  stage === "payment" ? "A tentativa de pagamento aguarda confirmação administrativa." :
                  "Nesta simulação, a confirmação libera o acesso ao ambiente."}
              </p>
            </div>

            {stage === "register" && (
              <>
                <div className={styles.planChoices}>
                  <button
                    type="button"
                    className={plan === "free" ? styles.planChoiceActive : styles.planChoice}
                    onClick={() => setPlan("free")}
                  >
                    <strong>Free / Trial</strong>
                    <span>Comece gratuitamente</span>
                    <small>Período de teste</small>
                  </button>
                  <button
                    type="button"
                    className={plan === "paid" ? styles.planChoiceActive : styles.planChoice}
                    onClick={() => setPlan("paid")}
                  >
                    <strong>Plano pago</strong>
                    <span>Assinatura com cobrança</span>
                    <small>Pagamento inicial</small>
                  </button>
                </div>
                <label className={styles.field}>
                  <span>Nome completo</span>
                  <span className={`${styles.inputMock} ${activeDemoField === "register-name" ? styles.fieldTyping : ""}`}><User size={17} /><span>{fullNameValue || " "}</span></span>
                </label>
                <label className={styles.field}>
                  <span>E-mail</span>
                  <span className={`${styles.inputMock} ${activeDemoField === "register-email" || activeDemoField === "login-email" ? styles.fieldTyping : ""}`}><Mail size={17} /><span>{emailValue || " "}</span></span>
                </label>
                <label className={styles.field}>
                  <span>Senha</span>
                  <span className={`${styles.inputMock} ${activeDemoField === "register-password" || activeDemoField === "login-password" ? styles.fieldTyping : ""}`}><Lock size={17} /><span>{passwordValue ? "•".repeat(passwordValue.length) : " "}</span></span>
                </label>
                <button type="button" className={styles.primaryButton} onClick={() => setStage("email")}>
                  Concluir cadastro demonstrativo
                </button>
              </>
            )}

            {stage === "email" && (
              <div className={styles.emailPreview}>
                <div className={styles.emailPreviewHeader}>
                  <Mail size={19} />
                  <strong>Caixa de entrada</strong>
                  <span>1 nova mensagem</span>
                </div>
                <div className={styles.emailPreviewSender}>
                  <span className={styles.emailAvatar}>C</span>
                  <div>
                    <strong>CCPF Platform</strong>
                    <small>para maria@exemplo.com</small>
                  </div>
                  <small>Agora</small>
                </div>
                <div className={styles.emailPreviewBody}>
                  <strong>Confirme seu endereço de e-mail</strong>
                  <p>Olá, Maria! Seu cadastro foi recebido. Confirme seu endereço para ativar sua conta e continuar.</p>
                  <button type="button" className={styles.primaryButton} onClick={() => setStage("verified")}>
                    Confirmar meu e-mail
                  </button>
                  <small>Mensagem fictícia para fins de demonstração.</small>
                </div>
              </div>
            )}

            {stage === "verified" && (
              <div className={styles.statusPanel}>
                <CheckCircle2 size={34} />
                <strong>E-mail verificado com sucesso!</strong>
                <p>Sua conta foi confirmada. O próximo passo é entrar com seu e-mail e senha.</p>
                <button type="button" className={styles.primaryButton} onClick={() => setStage("login")}>
                  Ir para o login
                </button>
              </div>
            )}

            {stage === "login" && (
              <>
                <label className={styles.field}>
                  <span>E-mail</span>
                  <span className={`${styles.inputMock} ${activeDemoField === "register-email" || activeDemoField === "login-email" ? styles.fieldTyping : ""}`}><Mail size={17} /><span>{emailValue || " "}</span></span>
                </label>
                <label className={styles.field}>
                  <span>Senha</span>
                  <span className={`${styles.inputMock} ${activeDemoField === "register-password" || activeDemoField === "login-password" ? styles.fieldTyping : ""}`}><Lock size={17} /><span>{passwordValue ? "•".repeat(passwordValue.length) : " "}</span></span>
                </label>
                <div className={styles.forgotPassword}>Esqueceu sua senha?</div>
                <button type="button" className={styles.primaryButton} onClick={() => setStage("company")}>
                  Entrar na demonstração
                </button>
              </>
            )}

            {stage === "company" && (
              <>
                <div className={styles.tip}>
                  <Info size={17} />
                  <span>O primeiro espaço já foi provisionado no cadastro. Agora confirme como ele será identificado.</span>
                </div>
                <label className={styles.field}>
                  <span>Nome da empresa</span>
                  <span className={`${styles.inputMock} ${activeDemoField === "company-name" ? styles.fieldTyping : ""}`}><Building2 size={17} /><span>{workspaceNameValue || " "}</span></span>
                </label>
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => plan === "free" ? enterDemo() : setStage("invoice")}
                >
                  Confirmar e continuar
                </button>
              </>
            )}

            {stage === "invoice" && (
              <div className={styles.invoicePreview}>
                <div><span>Plano contratado</span><strong>Plano demonstrativo</strong></div>
                <div><span>Valor da cobrança</span><strong>R$ 49,90</strong></div>
                <div><span>Vencimento</span><strong>Em 7 dias</strong></div>
                <div className={styles.paymentChoices}>
                  <strong>Forma de pagamento</strong>
                  <button
                    type="button"
                    className={`${paymentMethod === "PIX" ? styles.paymentChoiceActive : styles.paymentChoice} ${activeDemoField === "payment-method" ? styles.fieldTyping : ""}`}
                    onClick={() => setPaymentMethod("PIX")}
                  >
                    <Wallet size={18} /> PIX
                  </button>
                  <button
                    type="button"
                    className={paymentMethod === "BOLETO" ? styles.paymentChoiceActive : styles.paymentChoice}
                    onClick={() => setPaymentMethod("BOLETO")}
                  >
                    <Receipt size={18} /> Boleto bancário
                  </button>
                </div>
                <button type="button" className={styles.primaryButton} onClick={() => setStage("payment")}>
                  Gerar {paymentMethod === "PIX" ? "Pix" : "boleto"} demonstrativo
                </button>
                <small className={styles.demoDisclaimer}>Cobrança e dados exclusivamente fictícios.</small>
              </div>
            )}

            {stage === "payment" && (
              <div className={styles.statusPanel}>
                <Info size={32} />
                <strong>{paymentMethod === "PIX" ? "Pix gerado" : "Boleto gerado"}</strong>
                <p>Valor: R$ 49,90</p>
                <p>Forma: {paymentMethod === "PIX" ? "PIX" : "Boleto bancário"}</p>
                <span className={styles.pendingStatus}>Aguardando confirmação do pagamento</span>
                <div className={styles.tip}>
                  <Info size={17} />
                  <span>Gerar uma cobrança não significa que o pagamento foi realizado. A assinatura paga só é ativada após a confirmação.</span>
                </div>
                <button type="button" className={styles.primaryButton} onClick={() => setStage("approved")}>
                  Simular confirmação administrativa
                </button>
              </div>
            )}

            {stage === "approved" && (
              <div className={styles.statusPanel}>
                <CheckCircle2 size={34} />
                <strong>Assinatura ativada</strong>
                <p>O pagamento foi confirmado nesta simulação. Seu acesso está liberado.</p>
                <button type="button" className={styles.primaryButton} onClick={enterDemo}>
                  Acessar o CCPF
                </button>
              </div>
            )}

            {stage !== "register" && (
              <button type="button" className={styles.backButton} onClick={goBack}>
                Voltar à etapa anterior
              </button>
            )}

            <p className={styles.loginFooter}>
              © 2026 CCPF Platform · Demonstração ilustrativa
            </p>
          </div>

          <aside className={styles.stageExplanation}>
            <span className={styles.explanationIcon}>
              {stage === "email" || stage === "verified" ? <Mail size={21} /> :
                stage === "invoice" || stage === "payment" ? <CreditCard size={21} /> :
                stage === "company" ? <Building2 size={21} /> : <Info size={21} />}
            </span>
            <h4>
              {stage === "register" ? "1. Escolha como começar" :
                stage === "email" ? "2. Confirme seu e-mail" :
                stage === "verified" ? "3. Confirmação concluída" :
                stage === "login" ? "4. Acesse sua conta" :
                stage === "company" ? "5. Confirme o nome do espaço" :
                stage === "invoice" ? "6. Confira a cobrança" :
                stage === "payment" ? "7. Aguarde a confirmação" : "8. Acesso liberado"}
            </h4>
            <p>
              {stage === "register" && "O cadastro provisiona a conta, o primeiro espaço financeiro e a assinatura do plano escolhido."}
              {stage === "email" && "Na utilização real, o CCPF envia um link para seu endereço. Aqui, a caixa de entrada é fictícia."}
              {stage === "verified" && "Depois de confirmar o endereço, siga para o login e acesse sua conta."}
              {stage === "login" && "Após entrar, o sistema verifica se o nome do espaço inicial já foi confirmado."}
              {stage === "company" && "O espaço já existe desde o cadastro. No plano Free / Trial, o acesso é liberado depois desta confirmação."}
              {stage === "invoice" && "Nos planos pagos, o cadastro gera uma fatura pendente. Escolha Pix ou boleto para iniciar uma tentativa de pagamento."}
              {stage === "payment" && "A tentativa permanece pendente. A criação do Pix ou boleto não confirma o pagamento nem libera o acesso pago."}
              {stage === "approved" && "A confirmação administrativa é apenas simulada para demonstrar a ativação da assinatura."}
            </p>
            <div className={styles.tip}>
              <Info size={17} />
              <span>Todos os dados e ações desta demonstração são fictícios. Nenhuma conta, cobrança ou confirmação real é criada.</span>
            </div>
            {stage === "company" && (
              <div className={styles.currentWorkspace}>
                <span>Espaço provisionado</span>
                <strong>Família Oliveira</strong>
                <small>Responsável: Maria Oliveira</small>
              </div>
            )}
            {stage === "payment" && (
              <div className={styles.currentWorkspace}>
                <span>Status da assinatura</span>
                <strong>Aguardando pagamento</strong>
                <small>O acesso pago ainda não foi liberado.</small>
              </div>
            )}
          </aside>
        </div>
      ) : (
      <div className={styles.workspaceStage}>
          <div className={styles.appWindow}>
            <header className={styles.appHeader}>
              <div className={styles.headerLeft}>
                <button
                  type="button"
                  className={styles.mobileMenu}
                  aria-label="Alternar menu"
                  onClick={() => setMenuOpen((value) => !value)}
                >
                  <Menu size={19} />
                </button>

                <div className={styles.appBrand}>
                  <span className={styles.brandMark}>C</span>
                  <strong>CCPF</strong>
                </div>

                <div className={styles.workspaceSelector}>
                  <button
                    type="button"
                    onClick={() => setWorkspaceMenuOpen((value) => !value)}
                    aria-expanded={workspaceMenuOpen}
                  >
                    <Building2 size={16} />
                    <span>{workspace.name}</span>
                    <ChevronDown size={15} />
                  </button>

                  {workspaceMenuOpen && (
                    <div className={styles.workspaceDropdown}>
                      <strong>Selecionar ambiente</strong>
                      {workspaces.map((item) => (
                        <button
                          type="button"
                          key={item.id}
                          className={
                            selectedWorkspace === item.id
                              ? styles.workspaceSelected
                              : ""
                          }
                          onClick={() => {
                            setSelectedWorkspace(item.id);
                            setWorkspaceMenuOpen(false);
                          }}
                        >
                          <span className={styles.workspaceAvatar}>
                            {item.initials}
                          </span>
                          <span className={styles.workspaceOption}>
                            <strong>{item.name}</strong>
                            <small>{item.role}</small>
                          </span>
                          {selectedWorkspace === item.id && (
                            <CheckCircle2 size={16} />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.headerActions}>
                <span className={styles.headerIcon} title="Tema">
                  <Sun size={18} />
                </span>
                <span className={styles.headerIcon} title="Notificações">
                  <Bell size={18} />
                  <i />
                </span>
                <span className={styles.profile}>
                  <User size={17} />
                  <span>Maria Oliveira</span>
                </span>
                <button
                  type="button"
                  className={styles.logout}
                  onClick={() => {
                    setStage("login");
                    setScreen("login");
                    setMenuOpen(false);
                    setWorkspaceMenuOpen(false);
                  }}
                  title="Voltar ao acesso demonstrativo"
                >
                  <LogOut size={16} />
                  <span>Sair</span>
                </button>
              </div>
            </header>

            <div className={styles.appBody}>
              <aside
                className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ""}`}
              >
                {navigation.map((section) => (
                  <section className={styles.navSection} key={section.title}>
                    <h5>{section.title}</h5>
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const active = activePage === item.label;

                      return (
                        <button
                          type="button"
                          key={item.label}
                          className={active ? styles.navActive : styles.navItem}
                          onClick={() => {
                            setActivePage(item.label);
                            setMenuOpen(false);
                          }}
                        >
                          <Icon size={17} />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </section>
                ))}
              </aside>

              <main className={styles.mainContent}>
                <div className={styles.breadcrumb}>Principal / {activePage}</div>
                <div className={styles.pageHeading}>
                  <div>
                    <span className={styles.pageEyebrow}>AMBIENTE FINANCEIRO</span>
                    <h4>{activePage}</h4>
                    <p>
                      {activePage === "Dashboard"
                        ? "Acompanhe a visão geral das finanças do ambiente."
                        : `Esta é uma visualização ilustrativa da área ${activePage}.`}
                    </p>
                  </div>
                  <span className={styles.workspaceRole}>{workspace.role}</span>
                </div>

                {activePage === "Dashboard" ? (
                  <>
                    <div className={styles.summaryGrid}>
                      <article>
                        <span>Saldo total</span>
                        <strong>R$ 8.450,00</strong>
                        <small>Somatório das contas</small>
                      </article>
                      <article>
                        <span>Receitas do mês</span>
                        <strong>R$ 5.800,00</strong>
                        <small>Valores demonstrativos</small>
                      </article>
                      <article>
                        <span>Despesas do mês</span>
                        <strong>R$ 2.350,00</strong>
                        <small>Valores demonstrativos</small>
                      </article>
                    </div>

                    <div className={styles.chartMock}>
                      <div>
                        <strong>Movimentação financeira</strong>
                        <span>Exemplo de receitas e despesas</span>
                      </div>
                      <div className={styles.chartBars}>
                        {[45, 68, 52, 82, 61, 92, 72, 58, 76, 48, 88, 66].map(
                          (height, index) => (
                            <span key={index} style={{ height: `${height}%` }} />
                          ),
                        )}
                      </div>
                      <div className={styles.chartLegend}>
                        <span><i /> Receitas</span>
                        <span><i /> Despesas</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className={styles.modulePlaceholder}>
                    <span><Info size={23} /></span>
                    <strong>Área {activePage}</strong>
                    <p>
                      Você está explorando a navegação demonstrativa. No CCPF,
                      cada módulo reúne ferramentas específicas para organizar
                      e consultar suas informações.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActivePage("Dashboard")}
                    >
                      Voltar ao Dashboard
                    </button>
                  </div>
                )}
              </main>
            </div>
          </div>

          <aside className={styles.stageExplanation}>
            <span className={styles.explanationIcon}>
              <Building2 size={21} />
            </span>
            <h4>2. Confira o ambiente familiar</h4>
            <p>
              O ambiente selecionado define o contexto das informações
              financeiras exibidas. Se você participa de mais de um espaço,
              pode alternar entre eles pelo seletor no cabeçalho.
            </p>
            <div className={styles.tip}>
              <Info size={17} />
              <span>
                Confira o nome do ambiente antes de cadastrar ou alterar
                qualquer informação.
              </span>
            </div>
            <div className={styles.currentWorkspace}>
              <span>Ambiente selecionado</span>
              <strong>{workspace.name}</strong>
              <small>Perfil: {workspace.role}</small>
            </div>
            <div className={styles.tip}>
              <CheckCircle2 size={17} />
              <span>
                Experimente trocar o ambiente e navegar pelos itens do menu
                lateral. Tudo funciona apenas nesta demonstração.
              </span>
            </div>
          </aside>
        </div>
      )}

      <footer className={styles.demoNotice}>
        <Info size={16} />
        Esta é uma simulação visual com dados fictícios. Nenhum login,
        cadastro, alteração financeira ou chamada à API é realizado.
      </footer>
    </section>
  );
}
