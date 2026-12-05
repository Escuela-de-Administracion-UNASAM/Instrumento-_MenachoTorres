import type { Question, Variable } from "./types";

export const MATRIX_TITLE = "Matriz de operacionalización de variables";

/**
 * Una fila por indicador. `spans[fila][columna]` es cuántas filas ocupa la celda (0 = la cubre una de arriba).
 * La usan la pantalla y las descargas, para que muestren lo mismo.
 */
export function operationalMatrix(variables: Variable[], questions: Question[]) {
  const head = ["Variable", "Definición conceptual", "Definición operacional", "Dimensiones", "Indicadores", "Ítems", "Escala de medición"];
  const widths = [1.3, 2, 2, 1.4, 1.8, 0.7, 1.1];
  const rows: string[][] = [];
  const spans: number[][] = [];
  for (const v of variables) {
    const dimensions = v.dimensions.length ? v.dimensions : [{ id: "", name: "", indicators: [] }];
    const flat = dimensions.flatMap((d) => (d.indicators.length ? d.indicators : [{ id: "", name: "" }]).map((i, k, all) => ({ d, i, first: k === 0, size: all.length })));
    flat.forEach(({ d, i, first, size }, n) => {
      const items = questions.flatMap((q, k) => (i.id && q.indicatorId === i.id ? [k + 1] : []));
      rows.push([v.name, v.conceptual, v.operational, d.name, i.name, items.join(", "), v.measurementScale]);
      const whole = n === 0 ? flat.length : 0;
      spans.push([whole, whole, whole, first ? size : 0, 1, 1, whole]);
    });
  }
  return { head, widths, rows, spans };
}
