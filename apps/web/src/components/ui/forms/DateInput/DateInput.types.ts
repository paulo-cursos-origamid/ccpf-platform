/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import type { InputProps } from "../Input";

/** Define o tipo de dados usado por `DateInputProps`. */
export type DateInputProps = Omit<
  InputProps,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  value?: string | null;
  defaultValue?: string | null;

  onChange?: (value: string | null) => void;
};
