// Recorrido guiado: qué hace cada pantalla y qué falta para poder publicar.
import { listIndicators } from "./trace";
import type { Core, Question } from "./types";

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

export const STEPS: Step[] = [
  {
    slug: "configuracion", label: "Datos generales",
    help: "Cuenta de qué trata tu investigación. Estos datos aparecen en la portada de tus documentos y ayudan a la IA a redactar mejores preguntas.",
    example: "Población: «clientes mayores de edad de una tienda». Objetivo general: «Determinar la relación entre la calidad del servicio y la satisfacción».",
    missing: ({ core: { config: c } }) => [
      ...need(c.title.trim(), "el título"), ...need(c.author.trim(), "el autor o autora"),
      ...need(c.population.trim(), "la población"), ...need(c.generalObjective.trim(), "el objetivo general"),
    ],
  },
  {
    slug: "variables", label: "Variables",
    help: "Indica qué vas a medir. Cada variable se divide en dimensiones (sus partes) y cada dimensión en indicadores (señales concretas que se pueden preguntar).",
    example: "Variable «Calidad del servicio» → dimensión «Capacidad de respuesta» → indicador «Tiempo de atención».",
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
    help: "Crea las preguntas de cada indicador: pide propuestas a la IA o escríbelas tú. Lee y corrige todo lo que genere la IA antes de marcarlo como revisado.",
    example: "«El personal atendió mis solicitudes en un tiempo razonable.»",
    missing: ({ questions }) => [
      ...need(questions.length, "al menos una pregunta"),
      ...need(questions.every((q) => q.text.trim()), "el texto de todas las preguntas"),
      ...need(questions.every((q) => q.reviewed), "revisar las preguntas generadas por IA"),
    ],
  },
  { slug: "escalas", label: "Escalas de respuesta", help: "Son las opciones que la persona podrá marcar. Ya tienes una escala lista; cambia sus etiquetas solo si lo necesitas." },
  { slug: "diseno", label: "Diseño", help: "Elige cómo se verá la encuesta y los textos de bienvenida, instrucciones y agradecimiento. Puedes dejar los que ya vienen." },
  {
    slug: "consentimiento", label: "Consentimiento",
    help: "Es el aviso que cada persona lee y acepta antes de responder. Indica quién es responsable de los datos y cómo contactarle, y adapta el texto a tu estudio.",
    missing: ({ core: { consent: c } }) => [
      ...need(c.responsible.trim(), "la persona responsable"), ...need(c.contact.trim(), "un medio de contacto"),
      ...need(c.checkboxLabel.trim(), "el texto de la casilla de aceptación"),
    ],
  },
  { slug: "vista-previa", label: "Vista previa", help: "Recorre la encuesta tal como la verá quien responda, en computadora, tableta o celular. Aquí no se guarda nada." },
  { slug: "resultados", label: "Publicar y resultados", help: "Publica la encuesta, comparte el enlace o el código QR y sigue aquí las respuestas que vayan llegando." },
];

export const TOOLS: Step[] = [
  { slug: "validacion", label: "Juicio de expertos", help: "Prepara la ficha para que especialistas califiquen cada pregunta y registra sus observaciones." },
  { slug: "instrumentos", label: "Otros instrumentos", help: "Crea guías de entrevista, fichas de observación, listas de cotejo y otros instrumentos además de la encuesta." },
  { slug: "exportar", label: "Descargar documentos", help: "Descarga tu cuestionario en PDF, Word, Excel u otros formatos." },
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
