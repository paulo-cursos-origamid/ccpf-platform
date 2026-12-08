/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import type { HTMLAttributes, ReactNode, TableHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

import styles from "./Table.module.scss";

/** Define o contrato de dados usado por `TableProps`. */
export interface TableProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/** Define o contrato de dados usado por `TableSectionProps`. */
export interface TableSectionProps extends TableHTMLAttributes<HTMLTableSectionElement> {
  children: ReactNode;
}

/** Componente React `TableHeader` que renderiza a interface responsável por esta parte da tela. */
function TableHeader({ children, className, ...props }: TableSectionProps) {
  return (
    <thead className={cn(styles.header, className)} {...props}>
      {children}
    </thead>
  );
}

/** Componente React `TableBody` que renderiza a interface responsável por esta parte da tela. */
function TableBody({ children, className, ...props }: TableSectionProps) {
  return (
    <tbody className={cn(styles.body, className)} {...props}>
      {children}
    </tbody>
  );
}

/** Componente React `Table` que renderiza a interface responsável por esta parte da tela. */
export function Table({ children, className, ...props }: TableProps) {
  return (
    <div className={cn(styles.wrapper, className)} {...props}>
      <table className={styles.table}>{children}</table>
    </div>
  );
}

Table.Header = TableHeader;
Table.Body = TableBody;
