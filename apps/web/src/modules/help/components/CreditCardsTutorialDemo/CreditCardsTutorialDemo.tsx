"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./CreditCardsTutorialDemo.module.scss";

type DemoMode = "card" | "purchase" | "payment";

interface DemoField {
  key: string;
  label: string;
}

interface DemoStep extends DemoField {
  value: string;
}

const FIELDS: Record<DemoMode, DemoField[]> = {
  card: [
    { key: "name", label: "Nome do cartão" },
    { key: "brand", label: "Bandeira" },
    { key: "lastFourDigits", label: "Últimos quatro dígitos" },
    { key: "creditLimit", label: "Limite do cartão" },
    { key: "closingDay", label: "Dia de fechamento" },
    { key: "dueDay", label: "Dia de vencimento" },
  ],
  purchase: [
    { key: "title", label: "Descrição da compra" },
    { key: "totalAmount", label: "Valor total" },
    { key: "purchaseDate", label: "Data da compra" },
    { key: "installmentCount", label: "Quantidade de parcelas" },
    { key: "category", label: "Categoria de despesa" },
    { key: "description", label: "Observações" },
  ],
  payment: [
    { key: "account", label: "Conta de saída" },
    { key: "paymentMethod", label: "Forma de pagamento" },
    { key: "settledAt", label: "Data do pagamento" },
    { key: "principalAmount", label: "Principal amortizado" },
    { key: "interestAmount", label: "Juros" },
    { key: "feeAmount", label: "Taxas e multas" },
    { key: "discountAmount", label: "Desconto" },
  ],
};

const STEPS: Record<DemoMode, DemoStep[]> = {
  card: [
    { key: "name", label: "Nome do cartão", value: "Cartão principal" },
    { key: "brand", label: "Bandeira", value: "VISA" },
    { key: "lastFourDigits", label: "Últimos quatro dígitos", value: "4821" },
    { key: "creditLimit", label: "Limite do cartão", value: "R$ 8.000,00" },
    { key: "closingDay", label: "Dia de fechamento", value: "5" },
    { key: "dueDay", label: "Dia de vencimento", value: "12" },
  ],
  purchase: [
    { key: "title", label: "Descrição da compra", value: "Notebook" },
    { key: "totalAmount", label: "Valor total", value: "R$ 3.600,00" },
    { key: "purchaseDate", label: "Data da compra", value: "06/12/2026" },
    { key: "installmentCount", label: "Quantidade de parcelas", value: "10" },
    { key: "category", label: "Categoria de despesa", value: "Eletrônicos" },
    { key: "description", label: "Observações", value: "Compra demonstrativa" },
  ],
  payment: [
    { key: "account", label: "Conta de saída", value: "Caixa Econômica Federal" },
    { key: "paymentMethod", label: "Forma de pagamento", value: "PIX" },
    { key: "settledAt", label: "Data do pagamento", value: "06/12/2026" },
    { key: "principalAmount", label: "Principal amortizado", value: "R$ 700,00" },
    { key: "interestAmount", label: "Juros", value: "R$ 0,00" },
    { key: "feeAmount", label: "Taxas e multas", value: "R$ 0,00" },
    { key: "discountAmount", label: "Desconto", value: "R$ 20,00" },
  ],
};

const MODE_LABELS: Record<DemoMode, string> = {
  card: "Cadastrar cartão",
  purchase: "Registrar compra",
  payment: "Pagar fatura",
};

const MODE_DESCRIPTIONS: Record<DemoMode, string> = {
  card: "Configure os dados principais e os dias do ciclo do cartão.",
  purchase: "Registre uma compra e distribua o valor entre as faturas.",
  payment: "Escolha a conta de saída e informe os valores da liquidação.",
};

export function CreditCardsTutorialDemo() {
  const [mode, setMode] = useState<DemoMode>("card");
  const [values, setValues] = useState<Record<string, string>>({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const runRef = useRef(0);

  useEffect(() => {
    return () => {
      runRef.current += 1;
    };
  }, []);

  function stopAnimation() {
    runRef.current += 1;
    setIsPlaying(false);
  }

  function selectMode(nextMode: DemoMode) {
    stopAnimation();
    setMode(nextMode);
    setValues({});
    setIsComplete(false);
  }

  async function playAnimation() {
    stopAnimation();

    const runId = runRef.current;
    const steps = STEPS[mode];
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    setValues({});
    setIsComplete(false);
    setIsPlaying(true);

    const wait = (duration: number) =>
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, reducedMotion ? 0 : duration);
      });

    for (const step of steps) {
      if (runRef.current !== runId) return;

      let currentValue = "";

      for (const character of step.value) {
        if (runRef.current !== runId) return;

        currentValue += character;
        setValues((current) => ({
          ...current,
          [step.key]: currentValue,
        }));

        await wait(35);
      }

      await wait(260);
    }

    if (runRef.current === runId) {
      setIsPlaying(false);
      setIsComplete(true);
    }
  }

  const installmentValue = "R$ 360,00";
  const cashMovement = "R$ 680,00";

  return (
    <section className={styles.demo} aria-label="Demonstração do módulo de cartões">
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>Demonstração interativa</span>
          <h3>Como utilizar os cartões de crédito</h3>
          <p>
            Acompanhe o preenchimento dos formulários com dados fictícios.
            Nenhuma informação será salva.
          </p>
        </div>
        <span className={styles.demoTag}>Ambiente demonstrativo</span>
      </header>

      <nav className={styles.navigation} aria-label="Etapas da demonstração">
        {(Object.keys(MODE_LABELS) as DemoMode[]).map((item, index) => (
          <button
            key={item}
            type="button"
            className={`${styles.navButton} ${mode === item ? styles.active : ""}`}
            onClick={() => selectMode(item)}
            aria-pressed={mode === item}
          >
            <span className={styles.navNumber}>{index + 1}</span>
            {MODE_LABELS[item]}
          </button>
        ))}
      </nav>

      <div className={styles.content}>
        <main className={styles.main}>
          <div className={styles.sectionHeader}>
            <div>
              <h4>{MODE_LABELS[mode]}</h4>
              <p>{MODE_DESCRIPTIONS[mode]}</p>
            </div>
            <span className={styles.status}>
              {isPlaying
                ? "Preenchendo..."
                : isComplete
                  ? "Demonstração concluída"
                  : "Aguardando"}
            </span>
          </div>

          <div className={styles.form}>
            {FIELDS[mode].map((field) => (
              <label className={styles.field} key={field.key}>
                <span>{field.label}</span>
                <input
                  type="text"
                  value={values[field.key] ?? ""}
                  placeholder="Aguardando preenchimento..."
                  readOnly
                  aria-label={field.label}
                />
              </label>
            ))}

            {mode === "purchase" && (
              <div className={styles.preview}>
                <span>Valor estimado de cada parcela</span>
                <strong>{values.installmentCount ? installmentValue : "—"}</strong>
                <small>
                  O valor total é distribuído entre as 10 parcelas, preservando
                  o total da compra.
                </small>
              </div>
            )}

            {mode === "payment" && (
              <div className={styles.preview}>
                <span>Valor movimentado na conta</span>
                <strong>{values.discountAmount ? cashMovement : "—"}</strong>
                <small>
                  Principal + juros + taxas − desconto. O desconto reduz o
                  saldo da fatura sem movimentar dinheiro.
                </small>
              </div>
            )}

            <div className={styles.actions}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={playAnimation}
                disabled={isPlaying}
              >
                {isComplete ? "Assistir novamente" : "Assistir demonstração"}
              </button>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={stopAnimation}
                disabled={!isPlaying}
              >
                Interromper
              </button>
            </div>
          </div>
        </main>

        <aside className={styles.sidebar}>
          {mode === "card" && (
            <>
              <h4>Dados do cartão</h4>
              <p>
                O cartão reúne limite, bandeira e datas que determinam o ciclo
                das faturas.
              </p>
              <ul>
                <li>Nome e bandeira identificam o cartão.</li>
                <li>Os quatro últimos dígitos são opcionais.</li>
                <li>Limite deve ser maior que zero.</li>
                <li>Fechamento e vencimento usam dias de 1 a 31.</li>
              </ul>
            </>
          )}

          {mode === "purchase" && (
            <>
              <h4>Compra parcelada</h4>
              <p>
                Ao registrar uma compra, o sistema cria as parcelas e as
                distribui pelas faturas correspondentes.
              </p>
              <ul>
                <li>Descrição, valor, data e categoria são obrigatórios.</li>
                <li>É possível registrar de 1 a 120 parcelas.</li>
                <li>Subcategoria e observações são opcionais.</li>
                <li>A compra não movimenta diretamente uma conta bancária.</li>
                <li>Faturas fechadas ou pagas não recebem novas compras.</li>
              </ul>
            </>
          )}

          {mode === "payment" && (
            <>
              <h4>Pagamento da fatura</h4>
              <p>
                A liquidação registra o pagamento da obrigação e movimenta
                somente a conta selecionada.
              </p>
              <ul>
                <li>Conta bancária e forma de pagamento são obrigatórias.</li>
                <li>É possível realizar pagamentos parciais.</li>
                <li>O desconto reduz o saldo sem movimentar dinheiro.</li>
                <li>Juros e taxas aumentam o valor movimentado.</li>
                <li>O pagamento não cria uma segunda despesa no extrato.</li>
              </ul>
            </>
          )}

          <div className={styles.notice}>
            <strong>Importante</strong>
            <span>
              Esta é uma simulação visual. Os valores e registros não são
              enviados ao sistema.
            </span>
          </div>
        </aside>
      </div>
    </section>
  );
}
