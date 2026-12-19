import type { ReactNode } from "react";

/**
 * Define a grade responsiva para campos de formulário.
 *
 * O número de colunas é uma escolha de apresentação; em telas estreitas,
 * a grade reduz automaticamente para uma coluna.
 */
export type FormGridProps = {
  columns?: 1 | 2 | 3;
  gap?: "sm" | "md" | "lg";
  children: ReactNode;
  className?: string;
};
