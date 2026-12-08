/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import styles from "../ChartBackground.module.scss";

import { CHART_POINTS } from "../chart.points";

/** Componente React `ChartPoints` que renderiza a interface responsável por esta parte da tela. */
export function ChartPoints() {
  return (
    <>
      {CHART_POINTS.map((point, index) => (
        <circle
          key={point.id}
          cx={point.x}
          cy={point.y}
          r="6"
          className={styles.point}
          style={{
            animationDelay: `${index * 0.6}s`,
          }}
        />
      ))}
    </>
  );
}
