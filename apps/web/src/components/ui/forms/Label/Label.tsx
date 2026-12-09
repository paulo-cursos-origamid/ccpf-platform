/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import type { LabelProps } from "./Label.types";

import { cn } from "@/lib/utils";

import styles from "./Label.module.scss";

/** Componente React `Label` que renderiza a interface responsável por esta parte da tela. */
export function Label({ children, className, ...props }: LabelProps) {
  return (
    <label className={cn(styles.label, className)} {...props}>
      {children}
    </label>
  );
}
