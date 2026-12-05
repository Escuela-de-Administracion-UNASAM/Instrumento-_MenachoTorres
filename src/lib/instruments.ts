import { uid } from "./ids";
import type { Instrument, InstrumentType } from "./types";

interface Spec {
  name: string;
  fields: string[];
  columns: [key: string, label: string][];
  levels: string[];
  interview?: boolean;
  test?: boolean;
  instructions: string;
}

export const SPECS: Record<InstrumentType, Spec> = {
  entrevista: { name: "Guía de entrevista", fields: ["Entrevistado/a (código)", "Cargo o rol", "Entrevistador/a", "Fecha", "Lugar", "Duración"], columns: [], levels: [], interview: true, instructions: "Presente el estudio, solicite el consentimiento y formule las preguntas en orden flexible." },
  observacion: { name: "Ficha de observación", fields: ["Observador/a", "Lugar", "Fecha", "Hora"], columns: [["categoria", "Categoría"], ["indicador", "Indicador"], ["criterio", "Criterio"], ["escala", "Escala"], ["observaciones", "Observaciones"]], levels: ["No observado", "En proceso", "Logrado"], instructions: "Registre lo observado sin interpretar." },
  documental: { name: "Ficha de análisis documental", fields: ["Título del documento", "Tipo de documento", "Fuente", "Fecha del documento", "Ubicación", "Analista"], columns: [["aspecto", "Aspecto de análisis"], ["criterio", "Criterio"], ["contenido", "Contenido encontrado"], ["valoracion", "Valoración"], ["observaciones", "Observaciones"]], levels: [], instructions: "Complete una ficha por documento." },
  cotejo: { name: "Lista de cotejo", fields: ["Evaluado (código)", "Evaluador/a", "Fecha"], columns: [["indicador", "Indicador"], ["criterio", "Criterio"], ["observaciones", "Observaciones"]], levels: ["Sí", "No"], instructions: "Marque si se cumple cada criterio." },
  valoracion: { name: "Escala de valoración", fields: ["Evaluado (código)", "Evaluador/a", "Fecha"], columns: [["indicador", "Indicador"], ["criterio", "Criterio"], ["observaciones", "Observaciones"]], levels: ["Deficiente", "Regular", "Bueno", "Muy bueno"], instructions: "Marque el nivel alcanzado en cada criterio." },
  prueba: { name: "Prueba de conocimientos", fields: ["Código del participante", "Fecha", "Tiempo máximo"], columns: [], levels: [], test: true, instructions: "Marque una sola alternativa en cada pregunta." },
};

export function newInstrument(type: InstrumentType): Instrument {
  const s = SPECS[type];
  return {
    id: uid("n"), type, title: s.name, fields: s.fields.map((label) => ({ id: uid("f"), label, value: "" })), objective: "",
    instructions: s.instructions, levels: [...s.levels], mainQuestions: [], probingQuestions: [], rows: [], testItems: [], observations: "",
  };
}
