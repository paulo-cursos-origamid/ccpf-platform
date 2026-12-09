/** Define o contrato de dados usado por `ChartPoint`. */
/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
export interface ChartPoint {
  id: string;

  x: number;

  y: number;
}

/** Implementa o comportamento exportado `CHART_POINTS` neste módulo. */
export const CHART_POINTS: ChartPoint[] = [
  {
    id: "point-1",
    x: 250,
    y: 280,
  },

  {
    id: "point-2",
    x: 470,
    y: 220,
  },

  {
    id: "point-3",
    x: 670,
    y: 150,
  },
];
