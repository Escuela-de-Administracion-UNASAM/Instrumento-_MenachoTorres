import type { Core, Question, Review } from "./types";

export const VERDICTS: Record<Review["verdict"], string> = {
  "": "Sin dictamen",
  aplicable: "Aplicable",
  aplicable_con_observaciones: "Aplicable después de corregir las observaciones",
  no_aplicable: "No aplicable",
};

export const DISCLAIMER = "Esta ficha registra la opinión de un experto. Por sí sola no significa que el instrumento esté validado científicamente.";

const avg = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : null);

/** Promedio por ítem y criterio entre todos los expertos. */
export function evaluationMatrix(core: Core, questions: Question[], reviews: Review[]) {
  const head = ["N°", "Ítem", ...core.criteria.map((c) => c.name), "Promedio", "Expertos"];
  const rows = questions.map((q, i) => {
    const all: number[] = [];
    const byCriterion = core.criteria.map((c) => {
      const values = reviews.map((r) => r.items[q.id]?.scores[c.id]).filter((v): v is number => typeof v === "number");
      all.push(...values);
      return avg(values)?.toFixed(2) ?? "—";
    });
    const experts = reviews.filter((r) => Object.keys(r.items[q.id]?.scores ?? {}).length).length;
    return [String(i + 1), q.text, ...byCriterion, avg(all)?.toFixed(2) ?? "—", String(experts)];
  });
  return { head, rows };
}
