import { uid } from "./ids";
import { defaultScales } from "./scales";
import type { Consent, Core, Project, Question } from "./types";

export function defaultConsent(): Consent {
  const s = (heading: string, body: string) => ({ id: uid("c"), heading, body });
  return {
    title: "Consentimiento informado",
    sections: [
      s("Propósito", "Se le invita a participar en un estudio académico. Su propósito es recoger su opinión sobre el tema de la investigación."),
      s("Finalidad del tratamiento", "Las respuestas se usarán únicamente para analizar los resultados de esta investigación."),
      s("Voluntariedad", "Su participación es voluntaria. Puede dejar el cuestionario en cualquier momento antes de enviarlo."),
      s("Ausencia de consecuencias", "No participar o retirarse no le ocasionará ningún perjuicio ni consecuencia."),
      s("Confidencialidad", "El cuestionario no solicita su nombre ni su documento de identidad. Evite escribir datos que permitan identificarle. Los resultados se presentarán de forma agregada."),
      s("Uso académico", "La información tiene fines exclusivamente académicos."),
      s("Tratamiento y almacenamiento", "Las respuestas se almacenan en n8n Cloud, un servicio de un tercero cuyos servidores pueden estar fuera del Perú. La aplicación utiliza OpenAI solo para ayudar a la persona investigadora a redactar preguntas; sus respuestas no se envían a OpenAI. Los proveedores de alojamiento pueden registrar datos técnicos de la conexión, como la dirección IP."),
      s("Sus derechos", "Conforme a la Ley N.º 29733, Ley de Protección de Datos Personales, y su reglamento (D.S. N.º 016-2024-JUS), puede consultar o ejercer sus derechos sobre sus datos personales comunicándose con la persona responsable. Si las respuestas no permiten identificarle, puede no ser posible localizar las suyas después de enviadas."),
    ],
    responsible: "",
    contact: "",
    privacyNotice: "Solo la persona investigadora responsable de este proyecto, mediante su cuenta, accede a las respuestas desde la aplicación. Quienes administran los servicios de alojamiento podrían tener acceso técnico a los datos almacenados.",
    checkboxLabel: "He leído la información, tengo la edad para consentir según la normativa aplicable y acepto participar voluntariamente.",
    declineLabel: "Si no desea participar, puede cerrar esta página.",
    anonymous: true,
  };
}

export function defaultCore(title = "Nuevo proyecto"): Core {
  return {
    config: {
      title, institution: "", faculty: "", school: "", author: "", year: String(new Date().getFullYear()),
      approach: "Cuantitativo", researchType: "Aplicada", researchDesign: "No experimental, transversal",
      population: "", sample: "", unitOfAnalysis: "", generalObjective: "", specificObjectives: [],
    },
    variables: [],
    design: {
      layout: "clasico", showProgress: true, showNumbers: true,
      presentation: "Gracias por su interés en este estudio.",
      instructions: "Lea cada enunciado y marque la opción que mejor represente su respuesta. No hay respuestas correctas ni incorrectas.",
      thanks: "¡Gracias por su participación!",
    },
    consent: defaultConsent(),
    instruments: [],
    criteria: [
      { id: "claridad", name: "Claridad", description: "El ítem se comprende fácilmente." },
      { id: "coherencia", name: "Coherencia", description: "El ítem tiene relación lógica con el indicador." },
      { id: "relevancia", name: "Relevancia", description: "El ítem es esencial para la dimensión." },
      { id: "suficiencia", name: "Suficiencia", description: "Los ítems bastan para medir la dimensión." },
    ],
    maxScore: 4,
  };
}

export function newQuestion(scaleId: string, indicatorId = ""): Question {
  return { id: uid("q"), indicatorId, text: "", scaleId, required: true, aiGenerated: false, reviewed: true, justification: "" };
}

export function newProject(title: string): Omit<Project, "updatedAt"> {
  return { id: uid("p"), isDemo: false, core: defaultCore(title), questions: [], scales: defaultScales() };
}
