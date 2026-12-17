import type { ReactNode } from "react";

/**
 * Define uma seção visual de formulário.
 *
 * A seção agrupa campos relacionados e permite apresentar um título,
 * uma explicação e uma numeração opcional sem acoplar a estrutura
 * visual às regras de cadastro de cada módulo.
 */
export type FormSectionProps = {
  title: string;
  description?: string;
  number?: number | string;
  children: ReactNode;
  className?: string;
};
