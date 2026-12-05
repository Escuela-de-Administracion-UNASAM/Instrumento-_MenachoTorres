import { defaultCore, newQuestion } from "./defaults";
import { uid } from "./ids";
import { defaultScales } from "./scales";
import type { Project } from "./types";

/** Proyecto ficticio de demostración. No incluye respuestas. */
export function demoProject(): Omit<Project, "updatedAt"> {
  const title = "[DEMOSTRACIÓN] Calidad del servicio y satisfacción del cliente";
  const core = defaultCore(title);
  const scales = defaultScales();
  const scale = (k: string) => scales.find((s) => s.kind === k)!.id;
  Object.assign(core.config, {
    institution: "Universidad Ficticia de Demostración",
    faculty: "Facultad de Ciencias Empresariales (ficticia)",
    school: "Escuela de Administración (ficticia)",
    author: "Investigador/a de ejemplo",
    population: "Clientes adultos de una empresa de servicios ficticia",
    sample: "Muestra ficticia de 80 clientes",
    unitOfAnalysis: "Cliente",
    researchDesign: "No experimental, transversal, correlacional",
    generalObjective: "Determinar la relación entre la calidad del servicio y la satisfacción del cliente.",
    specificObjectives: [
      { id: uid("o"), text: "Describir la percepción de la calidad del servicio." },
      { id: uid("o"), text: "Describir el nivel de satisfacción del cliente." },
    ],
  });
  core.consent.responsible = "Investigador/a de ejemplo (ficticio)";
  core.consent.contact = "demo@ejemplo.invalid";

  const questions: Project["questions"] = [];
  const variable = (name: string, conceptual: string, operational: string, dims: [string, [string, string, string][]][]) => ({
    id: uid("v"), name, conceptual, operational, measurementScale: "Ordinal",
    dimensions: dims.map(([dim, indicators]) => ({
      id: uid("d"), name: dim,
      indicators: indicators.map(([ind, text, kind]) => {
        const id = uid("i");
        questions.push({ ...newQuestion(scale(kind), id), text });
        return { id, name: ind };
      }),
    })),
  });
  core.variables = [
    variable("Calidad del servicio", "Valoración que hace el cliente sobre el desempeño del servicio recibido (definición ficticia de ejemplo).", "Se mide con ítems sobre fiabilidad y capacidad de respuesta.", [
      ["Fiabilidad", [["Cumplimiento de plazos", "El servicio se entregó en el plazo acordado.", "likert"], ["Precisión", "La información que recibí fue correcta.", "likert"]]],
      ["Capacidad de respuesta", [["Rapidez de atención", "¿Con qué frecuencia recibe atención sin demoras?", "frecuencia"]]],
    ]),
    variable("Satisfacción del cliente", "Grado en que el servicio cumple las expectativas del cliente (definición ficticia de ejemplo).", "Se mide con ítems sobre experiencia global y lealtad.", [
      ["Experiencia global", [["Satisfacción general", "¿Cómo califica su experiencia general con el servicio?", "caritas"]]],
      ["Lealtad", [["Intención de recomendar", "Recomendaría este servicio a otras personas.", "likert"]]],
    ]),
  ];
  return { id: uid("p"), isDemo: true, core, questions, scales };
}
