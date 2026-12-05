import { SPECS } from "../instruments";
import { MATRIX_TITLE, operationalMatrix } from "../matrix";
import { traceRows } from "../trace";
import type { Instrument, Project, Review, Scale } from "../types";
import { DISCLAIMER, VERDICTS } from "../validation";

export type Block =
  | { t: "cover"; title: string; lines: string[] }
  | { t: "h"; text: string }
  | { t: "p"; text: string; bold?: boolean }
  | { t: "table"; head: string[]; rows: string[][]; widths?: number[]; spans?: number[][] }
  | { t: "item"; text: string; scale: Scale }
  | { t: "break" };

const cover = (p: Project, title: string): Block => {
  const c = p.core.config;
  return {
    t: "cover", title: c.title,
    lines: [p.isDemo ? "PROYECTO DE DEMOSTRACIÓN CON DATOS FICTICIOS" : "", c.institution, c.faculty, c.school, title, c.author && `Autor/a: ${c.author}`, c.year].filter(Boolean),
  };
};

export function surveyBlocks(p: Project): Block[] {
  const { config: c, design: d, consent: n } = p.core;
  const out: Block[] = [
    cover(p, "Cuestionario"), { t: "break" },
    { t: "h", text: "Título" }, { t: "p", text: c.title },
    { t: "h", text: "Objetivo" }, { t: "p", text: c.generalObjective || "(por completar)" },
    ...c.specificObjectives.map((o, i): Block => ({ t: "p", text: `${i + 1}. ${o.text}` })),
    { t: "h", text: "Presentación" }, { t: "p", text: d.presentation },
    { t: "h", text: n.title },
    ...n.sections.flatMap((s): Block[] => [{ t: "p", text: s.heading, bold: true }, { t: "p", text: s.body }]),
    { t: "p", text: `Responsable: ${n.responsible || "________"}   Contacto: ${n.contact || "________"}` },
    { t: "p", text: n.privacyNotice },
    { t: "p", text: `[   ] ${n.checkboxLabel}` },
    { t: "h", text: "Instrucciones" }, { t: "p", text: d.instructions },
    { t: "h", text: "Preguntas" },
  ];
  p.questions.forEach((q, i) => {
    const scale = p.scales.find((s) => s.id === q.scaleId)!;
    const flags = `${q.required ? " *" : ""}${q.aiGenerated && !q.reviewed ? " [Generado por IA, pendiente de revisión y validación]" : ""}`;
    out.push({ t: "item", text: `${d.showNumbers ? `${i + 1}. ` : ""}${q.text}${flags}`, scale });
  });
  const used = p.scales.filter((s) => p.questions.some((q) => q.scaleId === s.id));
  out.push({ t: "h", text: "Escalas" });
  for (const s of used) out.push({ t: "p", text: `${s.name}: ${s.options.map((o) => `${o.value} = ${o.label}`).join("; ")}` });
  out.push({ t: "h", text: "Agradecimiento" }, { t: "p", text: d.thanks });
  return out;
}

export function operationalBlocks(p: Project): Block[] {
  const m = operationalMatrix(p.core.variables, p.questions);
  return [
    { t: "h", text: MATRIX_TITLE },
    { t: "p", text: `${p.isDemo ? "PROYECTO DE DEMOSTRACIÓN CON DATOS FICTICIOS\n" : ""}${p.core.config.title}` },
    { t: "table", head: m.head, widths: m.widths, spans: m.spans, rows: m.rows.map((r) => r.map((c) => c || "—")) },
  ];
}

export function instrumentBlocks(p: Project, i: Instrument): Block[] {
  const spec = SPECS[i.type];
  const out: Block[] = [
    cover(p, i.title), { t: "break" }, { t: "h", text: "Datos generales" },
    { t: "table", head: ["Dato", "Valor"], rows: i.fields.map((f) => [f.label, f.value]), widths: [1, 2] },
    { t: "h", text: "Objetivo" }, { t: "p", text: i.objective },
    { t: "h", text: "Instrucciones" }, { t: "p", text: i.instructions },
  ];
  if (spec.interview) {
    out.push({ t: "h", text: "Preguntas principales" }, ...i.mainQuestions.map((q, n): Block => ({ t: "p", text: `${n + 1}. ${q.text}\n\n_______________________________________________` })));
    out.push({ t: "h", text: "Preguntas de profundización" }, ...i.probingQuestions.map((q, n): Block => ({ t: "p", text: `${n + 1}. ${q.text}\n\n_______________________________________________` })));
  }
  if (spec.columns.length) {
    const levels = i.type === "cotejo" || i.type === "valoracion" ? i.levels : [];
    const head = ["N°", ...spec.columns.map(([, l]) => l)];
    const rows = i.rows.map((r, n) => [String(n + 1), ...spec.columns.map(([k]) => r.cells[k] ?? "")]);
    const at = head.length - 1;
    head.splice(at, 0, ...levels);
    rows.forEach((r) => r.splice(at, 0, ...levels.map(() => "[ ]")));
    out.push({ t: "h", text: spec.name });
    if (i.type === "observacion" && i.levels.length) out.push({ t: "p", text: `Escala: ${i.levels.join(" | ")}` });
    out.push({ t: "table", head, rows, widths: head.map((h, n) => (n === 0 ? 0.4 : levels.includes(h) ? 0.7 : 1.6)) });
  }
  if (spec.test) {
    out.push({ t: "h", text: "Preguntas" });
    i.testItems.forEach((q, n) => out.push({ t: "p", text: `${n + 1}. ${q.statement} (${q.points} pts)\n${q.alternatives.map((a, j) => `    ${String.fromCharCode(97 + j)}) ${a.text}`).join("\n")}` }));
  }
  out.push({ t: "h", text: "Observaciones" }, { t: "p", text: i.observations || "_______________________________________________" });
  if (spec.test)
    out.push({ t: "break" }, { t: "h", text: "Clave y puntaje (uso exclusivo de quien evalúa)" }, {
      t: "table", head: ["Pregunta", "Clave", "Puntaje"], widths: [1, 1, 1],
      rows: [...i.testItems.map((q, n) => { const j = q.alternatives.findIndex((a) => a.id === q.correctId); return [String(n + 1), j < 0 ? "Sin definir" : String.fromCharCode(97 + j), String(q.points)]; }), ["Total", "", String(i.testItems.reduce((a, b) => a + b.points, 0))]],
    });
  return out;
}

export function reviewBlocks(p: Project, r?: Review): Block[] {
  const crit = p.core.criteria;
  return [
    cover(p, "Ficha de juicio de expertos"), { t: "break" },
    { t: "h", text: "Datos del experto" },
    { t: "table", head: ["Dato", "Valor"], widths: [1, 2], rows: [["Experto/a", r?.expertName ?? ""], ["Grado académico", r?.degree ?? ""], ["Especialidad", r?.specialty ?? ""], ["Fecha", r?.date ?? ""]] },
    { t: "h", text: "Objetivo de la investigación" }, { t: "p", text: p.core.config.generalObjective },
    { t: "h", text: `Criterios (puntaje de 1 a ${p.core.maxScore})` },
    { t: "table", head: ["Criterio", "Descripción"], widths: [1, 3], rows: crit.map((c) => [c.name, c.description]) },
    { t: "h", text: "Evaluación por ítem" },
    {
      t: "table", head: ["N°", "Indicador", "Ítem", ...crit.map((c) => c.name), "Observación"], widths: [0.4, 1.2, 2.2, ...crit.map(() => 0.8), 1.4],
      rows: traceRows(p.core.variables, p.questions, p.scales).map((x) => {
        const it = r?.items[x.question.id];
        return [String(x.number), x.indicator, x.question.text, ...crit.map((c) => String(it?.scores[c.id] ?? "")), it?.observation ?? ""];
      }),
    },
    { t: "h", text: "Observaciones generales" }, { t: "p", text: r?.generalObservations || "_______________________________________________" },
    { t: "h", text: "Dictamen" },
    { t: "p", text: r ? VERDICTS[r.verdict] : Object.values(VERDICTS).slice(1).map((v) => `[   ] ${v}`).join("\n") },
    { t: "p", text: `\n\nFirma: ______________________     ${r?.signature ?? ""}` },
    { t: "p", text: DISCLAIMER, bold: true },
  ];
}
