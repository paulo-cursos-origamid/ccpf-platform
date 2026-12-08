/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import type { TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

import styles from "./Textarea.module.scss";

/** Define o contrato de dados usado por `TextareaProps`. */
export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  fullWidth?: boolean;
}

/** Componente React `Textarea` que renderiza a interface responsável por esta parte da tela. */
export function Textarea({
  className,
  fullWidth = true,
  ...props
}: TextareaProps) {
  return (
    <textarea
      className={cn(
        styles.textarea,
        fullWidth && styles.fullWidth,
        className,
      )}
      {...props}
    />
  );
}