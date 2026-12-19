/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
"use client";

import styles from "./AnimatedBackground.module.scss";
import { AnimatedCoins } from "./AnimatedCoins";

/**
 * Background animado da Landing Page.
 *
 * Cria uma ambientação visual tecnológica e financeira para o CCPF
 * utilizando somente elementos HTML, SVG e CSS.
 *
 * Os elementos visuais são independentes das regras de negócio
 * e existem exclusivamente para reforçar a identidade visual
 * da Landing Page.
 */
export function AnimatedBackground() {
  return (
    <div className={styles.background} aria-hidden="true">
      {/* Grid financeiro em perspectiva */}
      <div className={styles.grid} />

      {/* Glows principais do ambiente */}
      <div className={`${styles.glow} ${styles.glowPrimary}`} />
      <div className={`${styles.glow} ${styles.glowSecondary}`} />
      <div className={`${styles.glow} ${styles.glowTertiary}`} />

      <AnimatedCoins />

      {/* Linhas financeiras */}
      <div className={styles.financialLines}>
        <span className={styles.lineOne} />
        <span className={styles.lineTwo} />
        <span className={styles.lineThree} />
      </div>

      {/* Cifrões flutuantes */}
      <div className={styles.particles}>
        <span>$</span>
        <span>$</span>
        <span>$</span>
        <span>$</span>
        <span>$</span>
        <span>$</span>
        <span>$</span>
        <span>$</span>
        <span>$</span>
        <span>$</span>
        <span>$</span>
        <span>$</span>
      </div>

      {/* Rede visual de conexões financeiras */}
      <div className={styles.connectionNetwork}>
        <span className={styles.nodeOne} />
        <span className={styles.nodeTwo} />
        <span className={styles.nodeThree} />
        <span className={styles.nodeFour} />
        <span className={styles.nodeFive} />
      </div>

      {/* Vignette para concentrar atenção no conteúdo */}
      <div className={styles.vignette} />
    </div>
  );
}
