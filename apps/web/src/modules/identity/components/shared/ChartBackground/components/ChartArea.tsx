/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import styles from "../ChartBackground.module.scss";

import { CHART_AREA } from "../chart.path";


/** Componente React `ChartArea` que renderiza a interface responsável por esta parte da tela. */
export function ChartArea() {
  return (
    <path
      className={styles.area}
      d={CHART_AREA}
    />
  );
}