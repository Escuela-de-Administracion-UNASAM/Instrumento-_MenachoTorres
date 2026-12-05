import "server-only";
import { z } from "zod";
import { listIndicators } from "../trace";
import type { Project } from "../types";
import { AppError } from "./errors";
import { callN8n } from "./n8n";

// Solo se envían datos del diseño de la investigación; nunca respuestas ni datos de encuestados.
const itemsSchema = z.object({
  items: z.array(z.object({ indicatorId: z.string(), texto: z.string().min(3).max(1000), escalaSugerida: z.string().max(300), justificacion: z.string().max(1500) })).min(1).max(8),
});
const reviewSchema = z.object({
  tieneProblemas: z.boolean(),
  problemas: z.array(z.object({ tipo: z.enum(["doble", "ambigua", "inductiva", "otro"]), explicacion: z.string().max(800) })).max(10),
  propuesta: z.string().max(1000),
});
export type ItemReview = z.infer<typeof reviewSchema>;

export async function generateItems(project: Project, indicatorId: string, scaleId: string, count: number) {
  const x = listIndicators(project.core.variables).find((i) => i.indicator.id === indicatorId);
  const scale = project.scales.find((s) => s.id === scaleId);
  if (!x || !scale) throw new AppError("Guarda el proyecto antes de generar: no se encontró el indicador o la escala.");
  if (!x.variable.name.trim() || !x.indicator.name.trim()) throw new AppError("La variable y el indicador necesitan nombre.");
  const raw = await callN8n<unknown>("it-generar-preguntas", "generate", {
    variable: x.variable.name,
    definicionConceptual: x.variable.conceptual,
    definicionOperacional: x.variable.operational,
    dimension: x.dimension.name,
    indicatorId,
    indicador: x.indicator.name,
    poblacion: project.core.config.population,
    objetivo: project.core.config.generalObjective,
    escala: `${scale.name}: ${scale.options.map((o) => o.label).join(" | ")}`,
    cantidad: count,
    itemsExistentes: project.questions.filter((q) => q.indicatorId === indicatorId).map((q) => q.text),
  }, 55_000);
  const parsed = itemsSchema.safeParse(raw);
  if (!parsed.success) throw new AppError("La IA devolvió una respuesta no válida. Vuelve a intentarlo.", 502);
  return parsed.data.items.slice(0, count).map((i) => ({ ...i, indicatorId }));
}

export async function reviewItem(project: Project, text: string, indicatorId: string) {
  const x = listIndicators(project.core.variables).find((i) => i.indicator.id === indicatorId);
  const raw = await callN8n<unknown>("it-revisar-item", "review", { item: text, indicador: x?.indicator.name ?? "", poblacion: project.core.config.population }, 55_000);
  const parsed = reviewSchema.safeParse(raw);
  if (!parsed.success) throw new AppError("La IA devolvió una respuesta no válida. Vuelve a intentarlo.", 502);
  return parsed.data;
}
