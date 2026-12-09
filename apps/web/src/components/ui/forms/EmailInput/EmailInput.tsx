/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import { Mail } from "@/components/icons";

import { Input } from "../Input";

import type { EmailInputProps } from "./EmailInput.types";

/** Componente React `EmailInput` que renderiza a interface responsável por esta parte da tela. */
export function EmailInput({ ...props }: EmailInputProps) {
  return (
    <Input
      {...props}
      type="email"
      leftIcon={<Mail size={18} strokeWidth={1.8} />}
    />
  );
}
