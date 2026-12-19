/**
 * Responsabilidade: apresentar a animação global de carregamento do CCPF.
 *
 * Este componente é compartilhado pelo loading de navegação do Next.js
 * e pelo AuthBoundary, que aguarda a inicialização da sessão na API.
 */
import styles from "./Loading.module.scss";

export function Loading() {
  return (
    <main
      className={styles.loading}
      role="status"
      aria-label="Carregando CCPF"
    >
      <section className={styles.content} aria-live="polite">
        <div className={styles.symbol}>
          <div className={styles.orbit} />
          <div className={styles.core}>C</div>
        </div>

        <h1>CCPF</h1>

        <p className={styles.description}>
          Preparando seu ambiente financeiro
        </p>

        <div className={styles.track}>
          <span className={styles.progress} />
        </div>

        <small className={styles.hint}>
          Carregando sua experiência...
        </small>
      </section>
    </main>
  );
}
