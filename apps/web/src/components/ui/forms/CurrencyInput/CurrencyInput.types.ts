/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import type { InputProps } from "../Input";

/** Define o tipo de dados usado por `CurrencyInputProps`. */
export type CurrencyInputProps = Omit<
  InputProps,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  value?: number | null;
  defaultValue?: number | null;
  currency?: string;

  onChange?: (value: number | null) => void;
};
