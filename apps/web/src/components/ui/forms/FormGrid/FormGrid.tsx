"use client";

import { cn } from "@/lib/utils";

import type { FormGridProps } from "./FormGrid.types";

import styles from "./FormGrid.module.scss";

/**
 * Organiza os campos em colunas sem impor larguras aos componentes filhos.
 *
 * O CSS mantém cada campo dentro da própria coluna e empilha a grade
 * em telas menores, evitando rolagem horizontal em formulários.
 */
export function FormGrid({
  columns = 2,
  gap = "md",
  children,
  className,
}: FormGridProps) {
  const columnClass = {
    1: styles.columns1,
    2: styles.columns2,
    3: styles.columns3,
  }[columns];

  const gapClass = {
    sm: styles.gapSm,
    md: styles.gapMd,
    lg: styles.gapLg,
  }[gap];

  return (
    <div className={cn(styles.grid, columnClass, gapClass, className)}>
      {children}
    </div>
  );
}
