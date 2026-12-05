// Recorrido guiado: qué hace cada pantalla y qué falta para poder publicar.
import { listIndicators } from "./trace";
import type { Config, Core, Question } from "./types";

type Data = { core: Core; questions: Question[] };
export type Step = {
  slug: string;
  label: string;
  help: string;
  example?: string;
  /** Lo que falta en un paso obligatorio. Los pasos sin esta función son opcionales o de revisión. */
  missing?: (p: Data) => string[];
};

const need = (ok: unknown, text: string) => (ok ? [] : [text]);

export type ConfigField = Exclude<keyof Config, "specificObjectives">;
/** Los datos generales se piden en tres partes; todos son obligatorios. */
export const CONFIG_SECTIONS: { id: string; title: string; intro: string; fields: [ConfigField, string][]; objectives?: boolean }[] = [
  { id: "investigacion", title: "Tu investigación", intro: "Los datos de la portada.", fields: [["title", "Título"], ["author", "Autor/a"], ["year", "Año"], ["institution", "Institución"], ["faculty", "Facultad"], ["school", "Escuela"]] },
  { id: "metodo", title: "Método", intro: "Cómo vas a investigar y con quiénes.", fields: [["approach", "Enfoque"], ["researchType", "Tipo de investigación"], ["researchDesign", "Diseño de investigación"], ["unitOfAnalysis", "Unidad de análisis"], ["population", "Población"], ["sample", "Muestra"]] },
  { id: "objetivos", title: "Objetivos", intro: "Qué quieres lograr.", fields: [["generalObjective", "Objetivo general"]], objectives: true },
];

export function sectionMissing(c: Config, s: (typeof CONFIG_SECTIONS)[number]) {
  return [
    ...s.fields.filter(([key]) => !c[key].trim()).map(([, label]) => label.toLowerCase()),
    ...need(!s.objectives || (c.specificObjectives.length && c.specificObjectives.every((o) => o.text.trim())), "objetivos específicos"),
  ];
}

export const STEPS: Step[] = [
  {
    slug: "configuracion", label: "Datos generales",
    help: "Completa las tres partes. Todos los datos son obligatorios.",
    example: "Población: «clientes mayores de edad de una tienda».",
    missing: ({ core: { config } }) => CONFIG_SECTIONS.flatMap((s) => sectionMissing(config, s)),
  },
  {
    slug: "variables", label: "Variables",
    help: "Indica qué vas a medir.",
    example: "Variable, dimensión, indicador y pregunta.",
    missing: ({ core }) => {
      const list = listIndicators(core.variables);
      return [
        ...need(list.length, "al menos un indicador"),
        ...need(core.variables.every((v) => v.name.trim()), "el nombre de cada variable"),
        ...need(list.every((x) => x.dimension.name.trim() && x.indicator.name.trim()), "el nombre de cada dimensión e indicador"),
      ];
    },
  },
  {
    slug: "preguntas", label: "Preguntas",
    help: "Escribe tus preguntas o pide propuestas a la IA.",
    example: "«El personal atendió mis solicitudes en un tiempo razonable.»",
    missing: ({ questions }) => [
      ...need(questions.length, "al menos una pregunta"),
      ...need(questions.every((q) => q.text.trim()), "el texto de todas las preguntas"),
      ...need(questions.every((q) => q.reviewed), "revisar las preguntas generadas por IA"),
    ],
  },
  { slug: "escalas", label: "Escalas de respuesta", help: "Las opciones que la persona podrá marcar. Ya tienes una lista." },
  { slug: "diseno", label: "Diseño", help: "Elige cómo se verá tu encuesta." },
  {
    slug: "consentimiento", label: "Consentimiento",
    help: "Lo que cada persona acepta antes de responder.",
    missing: ({ core: { consent: c } }) => [
      ...need(c.responsible.trim(), "la persona responsable"), ...need(c.contact.trim(), "un medio de contacto"),
      ...need(c.checkboxLabel.trim(), "el texto de la casilla de aceptación"),
    ],
  },
  { slug: "vista-previa", label: "Vista previa", help: "Así verán tu encuesta. Aquí no se guarda nada." },
  { slug: "resultados", label: "Publicar y resultados", help: "Comparte tu encuesta y revisa las respuestas." },
];

export const TOOLS: Step[] = [
  { slug: "validacion", label: "Juicio de expertos", help: "Registra la calificación de cada especialista." },
  { slug: "instrumentos", label: "Otros instrumentos", help: "Entrevistas, observación, listas de cotejo y más." },
  { slug: "exportar", label: "Descargar documentos", help: "Descarga tu cuestionario." },
];

export function progress(p: Data) {
  const required = STEPS.filter((s) => s.missing);
  const pending = required.filter((s) => s.missing!(p).length);
  return { total: required.length, done: required.length - pending.length, next: pending[0] };
}

/** Pantalla donde se corrige cada problema de publicación. */
export function fixFor(problem: string) {
  const slug = /consentimiento|casilla/i.test(problem) ? "consentimiento" : /imágenes/i.test(problem) ? "escalas" : "preguntas";
  return STEPS.find((s) => s.slug === slug)!;
}
