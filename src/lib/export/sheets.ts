import ExcelJS from "exceljs";
import { safeCell, toCsv } from "../stats";
import { traceRows } from "../trace";
import type { Project, Publication, SurveyResponse } from "../types";

type Sheet = { name: string; rows: (string | number)[][]; widths?: number[] };

export async function toXlsx(sheets: Sheet[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  for (const s of sheets) {
    const ws = wb.addWorksheet(s.name.slice(0, 31));
    s.rows.forEach((r) => ws.addRow(r.map((c) => (typeof c === "number" ? c : safeCell(c)))));
    ws.getRow(1).font = { bold: true };
    ws.views = [{ state: "frozen", ySplit: 1 }];
    ws.columns.forEach((c, i) => { c.width = s.widths?.[i] ?? 22; c.alignment = { wrapText: true, vertical: "top" }; });
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export function questionRows(p: Project): (string | number)[][] {
  return [
    ["N°", "Variable", "Dimensión", "Indicador", "Ítem", "Escala", "Opciones", "Obligatoria", "Estado"],
    ...traceRows(p.core.variables, p.questions, p.scales).map((r) => [
      r.number, r.variable, r.dimension, r.indicator, r.question.text, r.scale,
      p.scales.find((s) => s.id === r.question.scaleId)?.options.map((o) => `${o.value}=${o.label}`).join("; ") ?? "",
      r.question.required ? "Sí" : "No",
      r.question.aiGenerated ? (r.question.reviewed ? "Generado por IA, revisado, pendiente de validación" : "Generado por IA, pendiente de revisión y validación") : "Redacción manual",
    ]),
  ];
}

export function responseSheets(pub: Publication, responses: SurveyResponse[]): Sheet[] {
  const qs = pub.snapshot.questions;
  const complete = responses.filter((r) => r.status === "completa");
  const label = (qid: string, v: number) => pub.snapshot.scales.find((s) => s.id === qs.find((q) => q.id === qid)!.scaleId)?.options.find((o) => o.value === v)?.label ?? "";
  const meta = ["Participante", "Código", "Fecha de envío"];
  const row = (r: SurveyResponse, i: number) => [i + 1, r.participantCode, r.completedAt];
  return [
    { name: "Valores", rows: [[...meta, ...qs.map((_, i) => `P${i + 1}`)], ...complete.map((r, i) => [...row(r, i), ...qs.map((q) => r.answers[q.id] ?? "")])] },
    { name: "Etiquetas", rows: [[...meta, ...qs.map((_, i) => `P${i + 1}`)], ...complete.map((r, i) => [...row(r, i), ...qs.map((q) => (q.id in r.answers ? label(q.id, r.answers[q.id]) : ""))])] },
    { name: "Preguntas", rows: [["Código", "Pregunta"], ...qs.map((q, i) => [`P${i + 1}`, q.text])], widths: [10, 90] },
  ];
}

export const csv = (rows: (string | number)[][]) => toCsv(rows);
