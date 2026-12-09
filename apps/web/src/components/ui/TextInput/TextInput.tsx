/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import type { InputHTMLAttributes, ReactNode } from "react";

import { Input } from "../forms";

/** Define o tipo de dados usado por `TextInputProps`. */
export type TextInputProps = InputHTMLAttributes<HTMLInputElement> & {
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
};

/** Componente React `TextInput` que renderiza a interface responsável por esta parte da tela. */
export function TextInput({
  leftIcon,
  rightIcon,
  ...props
}: TextInputProps) {
  return (
    <Input
      {...props}
      type="text"
      leftIcon={leftIcon}
      rightIcon={rightIcon}
    />
  );
}
