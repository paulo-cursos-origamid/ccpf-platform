/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
"use client";

import { useEffect } from "react";

import { useThemeStore } from "@/stores/theme.store";

/** Define o contrato de dados usado por `Props`. */
interface Props {
  children: React.ReactNode;
}

/** Componente React `ThemeProvider` que renderiza a interface responsável por esta parte da tela. */
export function ThemeProvider({ children }: Props) {
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    const root = document.documentElement;

    if (theme !== "system") {
      root.dataset.theme = theme;
      return;
    }

    const mediaQuery = window.matchMedia(
      "(prefers-color-scheme: dark)",
    );

    /** Sincroniza o tema do documento com a preferência atual do sistema. */
    const applySystemTheme = () => {
      root.dataset.theme = mediaQuery.matches ? "dark" : "light";
    };

    applySystemTheme();

    mediaQuery.addEventListener("change", applySystemTheme);

    return () => {
      mediaQuery.removeEventListener("change", applySystemTheme);
    };
  }, [theme]);

  return children;
}