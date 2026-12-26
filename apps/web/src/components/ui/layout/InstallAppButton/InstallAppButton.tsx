"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import styles from "./InstallAppButton.module.scss";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/** Consulta se o navegador está executando o CCPF como aplicativo instalado. */
function getStandaloneSnapshot() {
  const browserNavigator = navigator as Navigator & { standalone?: boolean };

  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    browserNavigator.standalone === true
  );
}

/** Mantém o estado de instalação sincronizado com os eventos do navegador. */
function subscribeToStandalone(onChange: () => void) {
  const mediaQuery = window.matchMedia("(display-mode: standalone)");

  mediaQuery.addEventListener("change", onChange);
  window.addEventListener("appinstalled", onChange);

  return () => {
    mediaQuery.removeEventListener("change", onChange);
    window.removeEventListener("appinstalled", onChange);
  };
}

/** Identifica dispositivos que usam as instruções de instalação do Safari. */
function isAppleMobileDevice() {
  return (
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function InstallAppButton() {
  const [installPrompt, setInstallPrompt] =
    useState<InstallPromptEvent | null>(null);
  const [installationComplete, setInstallationComplete] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [isAppleMobile, setIsAppleMobile] = useState(false);

  const standalone = useSyncExternalStore(
    subscribeToStandalone,
    getStandaloneSnapshot,
    () => false,
  );

  const installed = standalone || installationComplete;

  useEffect(() => {
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };

    const handleInstalled = () => {
      setInstallationComplete(true);
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  function openInstallHelp() {
    setIsAppleMobile(isAppleMobileDevice());
    setShowHelp(true);
  }

  async function handleInstall() {
    if (!installPrompt) {
      openInstallHelp();
      return;
    }

    try {
      await installPrompt.prompt();
      const result = await installPrompt.userChoice;

      if (result.outcome === "accepted") {
        setInstallationComplete(true);
      }
    } catch {
      openInstallHelp();
    } finally {
      setInstallPrompt(null);
    }
  }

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
