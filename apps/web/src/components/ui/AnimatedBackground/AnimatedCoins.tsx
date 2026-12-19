/**
 * Responsabilidade: renderizar as três moedas financeiras animadas do CCPF.
 *
 * O componente compartilha os mesmos desenhos SVG e movimentos entre
 * o background da autenticação/landing e o carregamento da aplicação.
 */
import styles from "./AnimatedBackground.module.scss";

interface AnimatedCoinsProps {
  variant?: "background" | "loading";
}

export function AnimatedCoins({
  variant = "background",
}: AnimatedCoinsProps) {
  const containerClass =
    variant === "loading" ? styles.loadingCoins : styles.coins;

  return (
    <div className={containerClass} aria-hidden="true">
      {/* Moeda dourada */}
      <div className={`${styles.coin} ${styles.coinOne}`}>
        <svg viewBox="0 0 120 120" role="presentation" focusable="false">
          <defs>
            <linearGradient
              id="coinGoldGradient"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.95" />
              <stop offset="45%" stopColor="currentColor" stopOpacity="0.7" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.35" />
            </linearGradient>
          </defs>

          <circle cx="60" cy="60" r="49" fill="url(#coinGoldGradient)" />
          <circle cx="60" cy="60" r="43" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.65" />
          <circle cx="60" cy="60" r="35" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />

          <text
            x="60"
            y="76"
            textAnchor="middle"
            fontSize="48"
            fontWeight="800"
            fill="currentColor"
            fontFamily="Arial, sans-serif"
          >
            $
          </text>
        </svg>
      </div>

      {/* Moeda verde */}
      <div className={`${styles.coin} ${styles.coinTwo}`}>
        <svg viewBox="0 0 120 120" role="presentation" focusable="false">
          <defs>
            <linearGradient
              id="coinGreenGradient"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.9" />
              <stop offset="50%" stopColor="currentColor" stopOpacity="0.6" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.3" />
            </linearGradient>
          </defs>

          <circle cx="60" cy="60" r="49" fill="url(#coinGreenGradient)" />
          <circle cx="60" cy="60" r="43" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.65" />
          <circle cx="60" cy="60" r="35" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />

          <text
            x="60"
            y="76"
            textAnchor="middle"
            fontSize="42"
            fontWeight="800"
            fill="currentColor"
            fontFamily="Arial, sans-serif"
          >
            R$
          </text>
        </svg>
      </div>

      {/* Moeda azul */}
      <div className={`${styles.coin} ${styles.coinThree}`}>
        <svg viewBox="0 0 120 120" role="presentation" focusable="false">
          <defs>
            <linearGradient
              id="coinBlueGradient"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.85" />
              <stop offset="50%" stopColor="currentColor" stopOpacity="0.55" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.25" />
            </linearGradient>
          </defs>

          <circle cx="60" cy="60" r="49" fill="url(#coinBlueGradient)" />
          <circle cx="60" cy="60" r="43" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.65" />
          <circle cx="60" cy="60" r="35" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />

          <text
            x="60"
            y="76"
            textAnchor="middle"
            fontSize="48"
            fontWeight="800"
            fill="currentColor"
            fontFamily="Arial, sans-serif"
          >
            $
          </text>
        </svg>
      </div>
    </div>
  );
}
