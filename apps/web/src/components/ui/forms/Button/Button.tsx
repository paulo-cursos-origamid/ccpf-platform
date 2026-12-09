/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import { cn } from "@/lib/utils";

import type { ButtonProps } from "./Button.types";

import styles from "./Button.module.scss";

/** Componente React `Button` que renderiza a interface responsável por esta parte da tela. */
export function Button({
  children,
  className,
  variant = "primary",
  fullWidth = false,
  loading = false,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        styles.button,
        styles[variant],
        fullWidth && styles.fullWidth,
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? "Carregando..." : children}
    </button>
  );
}
