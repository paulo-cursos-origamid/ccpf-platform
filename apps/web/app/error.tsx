/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
"use client";

/** Define o tipo de dados usado por `ErrorProps`. */
type ErrorProps = {
  error: Error;
  reset: () => void;
};

/** Componente React `Error` que renderiza a interface responsável por esta parte da tela. */
export default function Error({ error, reset }: ErrorProps) {
  return (
    <main>
      <h1>Ocorreu um erro.</h1>

      <p>{error.message}</p>

      <button onClick={reset}>Tentar novamente</button>
    </main>
  );
}
