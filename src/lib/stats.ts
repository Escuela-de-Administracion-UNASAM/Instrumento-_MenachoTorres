import type { Snapshot, SurveyResponse } from "./types";

export function computeResults(snapshot: Snapshot, responses: SurveyResponse[]) {
  const complete = responses.filter((r) => r.status === "completa");
  const questions = snapshot.questions.map((q, i) => {
    const scale = snapshot.scales.find((s) => s.id === q.scaleId)!;
    const values = complete.map((r) => r.answers[q.id]).filter((v) => typeof v === "number");
    const options = scale.options.map((o) => {
      const count = values.filter((v) => v === o.value).length;
      return { value: o.value, label: o.label, emoji: o.emoji, count, percent: values.length ? (count * 100) / values.length : 0 };
    });
    return { number: i + 1, id: q.id, text: q.text, scaleKind: scale.kind, scaleName: scale.name, n: values.length, options };
  });
  // Distribución Likert agregada, agrupando por escala de acuerdo
  const likert = questions.filter((q) => q.scaleKind === "likert");
  return {
    participants: responses.length,
    completed: complete.length,
    pending: responses.length - complete.length,
    questions,
    likert,
  };
}

export type Results = ReturnType<typeof computeResults>;

export function validateAnswers(snapshot: Snapshot, answers: Record<string, number>): string | null {
  for (const [qid, value] of Object.entries(answers)) {
    const q = snapshot.questions.find((x) => x.id === qid);
    const scale = q && snapshot.scales.find((s) => s.id === q.scaleId);
    if (!scale || !scale.options.some((o) => o.value === value)) return "Hay respuestas que no corresponden a la encuesta.";
  }
  const missing = snapshot.questions.filter((q) => q.required && !(q.id in answers));
  return missing.length ? "Faltan preguntas obligatorias por responder." : null;
}

/** Evita que una hoja de cálculo interprete texto como fórmula. */
export function safeCell(v: unknown): string {
  const s = String(v ?? "");
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

export function toCsv(rows: unknown[][]): string {
  return "﻿" + rows.map((r) => r.map((c) => `"${safeCell(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
}
