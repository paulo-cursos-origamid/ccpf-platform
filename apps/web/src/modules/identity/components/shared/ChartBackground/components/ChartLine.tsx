/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import styles from "../ChartBackground.module.scss";

import { CHART_PATH } from "../chart.path";

/** Componente React `ChartLine` que renderiza a interface responsável por esta parte da tela. */
export function ChartLine() {
  return <path id="chartPath" className={styles.line} d={CHART_PATH} />;
}
