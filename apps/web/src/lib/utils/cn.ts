/** Implementa o comportamento exportado `cn` neste módulo. */
/**
 * Responsabilidade deste módulo: fornece utilitários auxiliares desta área.
 */
export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}