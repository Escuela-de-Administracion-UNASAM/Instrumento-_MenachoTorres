import { uid } from "./ids";
import type { Scale, ScaleKind } from "./types";

export const KIND_LABELS: Record<ScaleKind, string> = {
  likert: "Likert de acuerdo",
  caritas: "Caritas",
  imagen: "Imágenes",
  frecuencia: "Frecuencia",
  importancia: "Importancia",
  satisfaccion: "Satisfacción",
  intensidad: "Intensidad",
  personalizada: "Personalizada",
};

const PRESETS: Record<Exclude<ScaleKind, "imagen" | "personalizada">, string[]> = {
  likert: ["Totalmente en desacuerdo", "En desacuerdo", "Ni de acuerdo ni en desacuerdo", "De acuerdo", "Totalmente de acuerdo"],
  caritas: ["Muy malo", "Malo", "Regular", "Bueno", "Excelente"],
  frecuencia: ["Nunca", "Casi nunca", "A veces", "Casi siempre", "Siempre"],
  importancia: ["Nada importante", "Poco importante", "Medianamente importante", "Importante", "Muy importante"],
  satisfaccion: ["Muy insatisfecho/a", "Insatisfecho/a", "Ni satisfecho/a ni insatisfecho/a", "Satisfecho/a", "Muy satisfecho/a"],
  intensidad: ["Nada", "Poco", "Moderadamente", "Bastante", "Mucho"],
};

export const FACES = ["😡", "🙁", "😐", "🙂", "😍"];

export function makeScale(kind: ScaleKind, points = 5, id = uid("s")): Scale {
  const preset = kind === "imagen" || kind === "personalizada" ? null : PRESETS[kind];
  const n = preset ? preset.length : points;
  return {
    id,
    kind,
    name: preset ? KIND_LABELS[kind] : `${KIND_LABELS[kind]} (${n} puntos)`,
    imageSize: 80,
    options: Array.from({ length: n }, (_, i) => ({
      id: `${id}o${i + 1}`,
      value: i + 1,
      label: preset ? preset[i] : `Opción ${i + 1}`,
      ...(kind === "caritas" ? { emoji: FACES[i] } : {}),
    })),
  };
}

export function defaultScales(): Scale[] {
  return (["likert", "caritas", "frecuencia", "importancia", "satisfaccion", "intensidad"] as const).map((k) => makeScale(k));
}

const RULES: { test: RegExp; expected: ScaleKind[]; message: string }[] = [
  { test: /(con qué frecuencia|cuántas veces|qué tan seguido|con que frecuencia)/i, expected: ["frecuencia"], message: "El ítem pregunta por frecuencia: conviene una escala de frecuencia." },
  { test: /(qué tan importante|que tan importante|cuán importante)/i, expected: ["importancia"], message: "El ítem pregunta por importancia: conviene una escala de importancia." },
  { test: /(qué tan satisfech|que tan satisfech|cuán satisfech|nivel de satisfacción)/i, expected: ["satisfaccion", "caritas", "imagen"], message: "El ítem pregunta por satisfacción: conviene una escala de satisfacción o de caritas." },
  { test: /(en qué medida|cuánto le |qué tanto|que tanto)/i, expected: ["intensidad"], message: "El ítem pregunta por intensidad: conviene una escala de intensidad." },
];

/** Aviso orientativo (por palabras clave) cuando la escala no parece coherente con el ítem. */
export function coherenceWarning(text: string, scale: Scale | undefined): string | null {
  if (!scale) return "El ítem no tiene una escala asignada.";
  if (scale.kind === "personalizada") return null;
  const rule = RULES.find((r) => r.test.test(text));
  if (rule) return rule.expected.includes(scale.kind) ? null : rule.message;
  if (scale.kind === "frecuencia" && /\b(siempre|nunca|frecuentemente|a veces)\b/i.test(text))
    return "El enunciado ya incluye un adverbio de frecuencia que se repite en la escala.";
  if (/^\s*¿/.test(text) && scale.kind === "likert")
    return "La escala de acuerdo funciona mejor con una afirmación que con una pregunta.";
  return null;
}
