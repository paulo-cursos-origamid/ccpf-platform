/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import type { SelectHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

import styles from "./Select.module.scss";

/** Define o contrato de dados usado por `SelectProps`. */
export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  fullWidth?: boolean;
}

/** Componente React `Select` que renderiza a interface responsável por esta parte da tela. */
export function Select({
  className,
  fullWidth = true,
  children,
  ...props
}: SelectProps) {
  return (
    <select
      className={cn(styles.select, fullWidth && styles.fullWidth, className)}
      {...props}
    >
      {children}
    </select>
  );
}
