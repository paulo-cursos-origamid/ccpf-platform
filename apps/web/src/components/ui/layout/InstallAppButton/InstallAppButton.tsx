"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Modal } from "@/components/ui/overlay/Modal";
import { Button } from "@/components/ui/forms/Button";
import { BrandIcon } from "@/components/shared/BrandIcon";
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

/** Mantém o estado de instalação sincronizado com o navegador. */
function subscribeToStandalone(onChange: () => void) {
  const mediaQuery = window.matchMedia("(display-mode: standalone)");

  mediaQuery.addEventListener("change", onChange);
  window.addEventListener("appinstalled", onChange);

  return () => {
    mediaQuery.removeEventListener("change", onChange);
    window.removeEventListener("appinstalled", onChange);
  };
}

/** Identifica dispositivos que utilizam as instruções específicas do Safari. */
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

      <Modal
        open={showHelp}
        onClose={() => setShowHelp(false)}
        title="Adicionar CCPF ao dispositivo"
        className={styles.installModal}
      >
        <div className={styles.installContent}>
          <div className={styles.installBrand}>
            <BrandIcon size={36} aria-hidden="true" />
            <span>CCPF</span>
          </div>

          <p className={styles.installDescription}>
            Tenha acesso ao CCPF diretamente pela tela inicial do seu
            dispositivo, com uma experiência de aplicativo.
          </p>

          <div className={styles.installSteps}>
            <h3>Como instalar</h3>

            {isAppleMobile ? (
              <ol>
                <li>Abra o CCPF no navegador Safari.</li>
                <li>Toque no botão Compartilhar.</li>
                <li>
                  Selecione Adicionar à Tela de Início e confirme em
                  Adicionar.
                </li>
              </ol>
            ) : (
              <ol>
                <li>Abra o menu do navegador.</li>
                <li>
                  Escolha Instalar CCPF ou Instalar aplicativo, conforme a
                  opção disponível.
                </li>
                <li>Confirme a instalação quando solicitado.</li>
              </ol>
            )}
          </div>

          <p className={styles.installHint}>
            As opções podem variar de acordo com o navegador e o dispositivo.
          </p>

          <Button
            type="button"
            variant="primary"
            fullWidth
            onClick={() => setShowHelp(false)}
          >
            Entendi
          </Button>
        </div>
      </Modal>
    </>
  );
}
