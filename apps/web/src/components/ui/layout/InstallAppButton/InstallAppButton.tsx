"use client";

import { useEffect, useState } from "react";
import styles from "./InstallAppButton.module.scss";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [isAppleMobile, setIsAppleMobile] = useState(false);

  useEffect(() => {
    // Detecta instalações existentes e identifica o fluxo específico do Safari no iPhone.
    const browserNavigator = navigator as Navigator & { standalone?: boolean };
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      browserNavigator.standalone === true;

    setInstalled(standalone);
    setIsAppleMobile(
      /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    );

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };

    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) {
      setShowHelp(true);
      return;
    }

    try {
      await installPrompt.prompt();
      const result = await installPrompt.userChoice;
      if (result.outcome === "accepted") setInstalled(true);
    } catch {
      setShowHelp(true);
    } finally {
      setInstallPrompt(null);
    }
  };

  if (installed) return null;

  return (
    <>
      <button
        type="button"
        className={styles.installButton}
        onClick={() => void handleInstall()}
        aria-label="Instalar CCPF no dispositivo"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 3v11m0 0 4-4m-4 4-4-4M5 16v4h14v-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>Instalar CCPF</span>
      </button>

      {showHelp && (
        <div className={styles.backdrop} onClick={() => setShowHelp(false)}>
          <section
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-ccpf-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className={styles.closeButton}
              onClick={() => setShowHelp(false)}
              aria-label="Fechar"
            >
              ×
            </button>

            <div className={styles.dialogIcon}>CCPF</div>
            <h2 id="install-ccpf-title">Adicionar CCPF ao dispositivo</h2>

            {isAppleMobile ? (
              <p>
                No Safari, toque em <strong>Compartilhar</strong>, selecione
                <strong> Adicionar à Tela de Início</strong> e confirme em
                <strong> Adicionar</strong>.
              </p>
            ) : (
              <p>
                Abra o menu do navegador e escolha <strong>Instalar CCPF</strong>,
                <strong> Instalar aplicativo</strong> ou
                <strong> Criar atalho</strong>, conforme as opções disponíveis.
              </p>
            )}

            <button
              type="button"
              className={styles.confirmButton}
              onClick={() => setShowHelp(false)}
            >
              Entendi
            </button>
          </section>
        </div>
      )}
    </>
  );
}
