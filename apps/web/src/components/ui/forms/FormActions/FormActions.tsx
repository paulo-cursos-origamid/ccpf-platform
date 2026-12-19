"use client";

import { cn } from "@/lib/utils";

import type { FormActionsProps } from "./FormActions.types";

import styles from "./FormActions.module.scss";

/**
 * Padroniza o posicionamento das ações de cancelar, salvar e confirmar.
 */
export function FormActions({ children, className }: FormActionsProps) {
  return (
    <div className={cn(styles.actions, className)}>
      {children}
    </div>
  );
}
