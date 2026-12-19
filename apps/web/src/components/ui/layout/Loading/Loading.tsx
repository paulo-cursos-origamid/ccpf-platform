/**
 * Responsabilidade: apresentar a animação global de carregamento do CCPF.
 *
 * Reutiliza as moedas financeiras originais da identidade visual do login,
 * mantendo a mesma animação durante a navegação e a inicialização da sessão.
 */
import { AnimatedCoins } from "@/components/ui/AnimatedBackground";

import styles from "./Loading.module.scss";

export function Loading() {
  return (
    <main
      className={styles.loading}
      role="status"
      aria-label="Carregando CCPF"
    >
      <section className={styles.content} aria-live="polite">
        <div className={styles.coinStage}>
          <AnimatedCoins variant="loading" />
        </div>

        <h1>CCPF</h1>

        <p className={styles.description}>
          Preparando seu ambiente financeiro
        </p>
      </section>
    </main>
  );
}
