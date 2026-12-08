/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import type { InputHTMLAttributes, ReactNode } from "react";

/** Define o tipo de dados usado por `InputProps`. */
export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  error?: boolean;

  fullWidth?: boolean;

  leftIcon?: ReactNode;

  rightIcon?: ReactNode;
}
