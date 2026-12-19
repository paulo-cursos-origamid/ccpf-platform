import type { ReactNode } from "react";

/**
 * Define a área de ações de um formulário.
 *
 * Recebe os botões do próprio formulário para preservar seus estados,
 * variantes e callbacks, padronizando somente o alinhamento.
 */
export type FormActionsProps = {
  children: ReactNode;
  className?: string;
};
