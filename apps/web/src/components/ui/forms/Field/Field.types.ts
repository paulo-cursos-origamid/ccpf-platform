/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import type { ReactNode } from "react";

/** Define o tipo de dados usado por `FieldProps`. */
export type FieldProps = {
  label?: string;

  htmlFor?: string;

  helperText?: string;

  error?: string;

  required?: boolean;

  children: ReactNode;

  className?: string;
}