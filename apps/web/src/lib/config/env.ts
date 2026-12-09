/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

/** Implementa o comportamento exportado `env` neste módulo. */
export const env = {
  apiUrl: API_URL.replace(/\/$/, ""),
};
