/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
"use client";

import { useEffect, useRef } from "react";

import { useIdentityStore } from "../stores/identity.store";

/** Define o contrato de dados usado por `IdentityProviderProps`. */
interface IdentityProviderProps {
  children: React.ReactNode;
}

/** Componente React `IdentityProvider` que renderiza a interface responsável por esta parte da tela. */
export function IdentityProvider({ children }: IdentityProviderProps) {
  const initialize = useIdentityStore((state) => state.initialize);

  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) {
      return;
    }

    initialized.current = true;

    void initialize();
  }, [initialize]);

  return <>{children}</>;
}
