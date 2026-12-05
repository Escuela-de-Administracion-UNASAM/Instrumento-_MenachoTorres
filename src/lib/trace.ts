import type { Question, Scale, Variable } from "./types";

export function listIndicators(variables: Variable[]) {
  return variables.flatMap((v) =>
    v.dimensions.flatMap((d) => d.indicators.map((i) => ({ variable: v, dimension: d, indicator: i }))),
  );
}

export function traceRows(variables: Variable[], questions: Question[], scales: Scale[]) {
  const map = new Map(listIndicators(variables).map((x) => [x.indicator.id, x]));
  return questions.map((q, i) => {
    const x = map.get(q.indicatorId);
    return {
      number: i + 1,
      question: q,
      variable: x?.variable.name ?? "",
      dimension: x?.dimension.name ?? "",
      indicator: x?.indicator.name ?? "",
      scale: scales.find((s) => s.id === q.scaleId)?.name ?? "",
    };
  });
}

export function toSnapshot(p: { isDemo: boolean; core: import("./types").Core; questions: Question[]; scales: Scale[] }) {
  const used = new Set(p.questions.map((q) => q.scaleId));
  return {
    title: p.core.config.title,
    institution: p.core.config.institution,
    author: p.core.config.author,
    isDemo: p.isDemo,
    design: p.core.design,
    consent: p.core.consent,
    // La justificación de la IA es interna: no se publica a los encuestados.
    questions: p.questions.map((q) => ({ ...q, justification: "" })),
    scales: p.scales.filter((s) => used.has(s.id)),
  };
}

export function publishProblems(p: { core: import("./types").Core; questions: Question[]; scales: Scale[] }) {
  const out: string[] = [];
  if (!p.questions.length) out.push("Agrega al menos una pregunta.");
  if (p.questions.some((q) => !q.text.trim())) out.push("Hay preguntas sin texto.");
  if (p.questions.some((q) => !p.scales.some((s) => s.id === q.scaleId))) out.push("Hay preguntas sin escala.");
  if (p.questions.some((q) => !q.reviewed)) out.push("Hay ítems generados por IA pendientes de revisión.");
  if (p.scales.some((s) => s.kind === "imagen" && p.questions.some((q) => q.scaleId === s.id) && s.options.some((o) => !o.image)))
    out.push("Hay una escala de imágenes en uso con opciones sin imagen.");
  if (!p.core.consent.responsible.trim() || !p.core.consent.contact.trim())
    out.push("Completa responsable y contacto en el consentimiento.");
  if (!p.core.consent.checkboxLabel.trim()) out.push("Escribe el texto de la casilla de aceptación.");
  return out;
}
