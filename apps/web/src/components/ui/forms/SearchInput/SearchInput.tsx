/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import { Input } from "../Input";

import type { SearchInputProps } from "./SearchInput.types";

/** Componente React `SearchInput` que renderiza a interface responsável por esta parte da tela. */
export function SearchInput({ ...props }: SearchInputProps) {
  return (
    <Input {...props} type="search" autoComplete="off" inputMode="search" />
  );
}
