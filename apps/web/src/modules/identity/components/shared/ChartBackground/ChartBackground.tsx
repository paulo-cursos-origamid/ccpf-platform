/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import styles from "./ChartBackground.module.scss";

import { CHART_HEIGHT, CHART_WIDTH } from "./chart.constants";

import { ChartDefs } from "./components/ChartDefs";
import { ChartGrid } from "./components/ChartGrid";

import { ChartLine } from "./components/ChartLine";
import { ChartPoints } from "./components/ChartPoints";
import { ChartArrow } from "./components/ChartArrow";
import { ChartParticles } from "./components/ChartParticles";
import { ChartArea } from "../ChartBackground/components/ChartArea"

/** Componente React `ChartBackground` que renderiza a interface responsável por esta parte da tela. */
export function ChartBackground() {
  return (
    <div className={styles.chart}>
      <svg
        className={styles.svg}
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        preserveAspectRatio="xMidYMid slice"
      >
        <ChartDefs />

        <ChartGrid />

        <ChartArea />

        <ChartLine />

        <ChartPoints />

        <ChartArrow />

        <ChartParticles />
      </svg>
    </div>
  );
}
