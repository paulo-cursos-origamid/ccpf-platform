/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import type { InputProps } from "../Input";

/** Define o tipo de dados usado por `PasswordInputProps`. */
export type PasswordInputProps =
  Omit<InputProps, "type">;