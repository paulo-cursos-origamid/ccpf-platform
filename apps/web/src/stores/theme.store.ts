/**
 * Responsabilidade deste módulo: gerencia o estado compartilhado desta área.
 */
import { create } from "zustand";

/** Define o tipo de dados usado por `Theme`. */
export type Theme = "light" | "dark" |"system";

/** Define o contrato de dados usado por `ThemeStore`. */
interface ThemeStore {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

/** Hook React `useThemeStore` que encapsula estado, efeitos ou consultas relacionadas à sua responsabilidade. */
export const useThemeStore = create<ThemeStore>((set) => ({
  theme: "system",

  setTheme: (theme) => {
    set({ theme });
  },

  toggleTheme: () => {
    set((state) => ({
      theme: state.theme === "light" ? "dark" : "light",
    }));
  },
}));