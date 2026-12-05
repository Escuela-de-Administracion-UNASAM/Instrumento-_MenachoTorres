import { z } from "zod";

const t = (max = 4000) => z.string().max(max);
export const idSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, "Identificador no válido");

export const MAX_IMAGE_CHARS = 60_000; // ~45 KB por imagen ya comprimida
export const MAX_SCALES_CHARS = 900_000;
export const TABLE_CAPACITY_BYTES = 50 * 1024 * 1024;

export const configSchema = z.object({
  title: t(300),
  institution: t(300),
  faculty: t(300),
  school: t(300),
  author: t(300),
  year: t(10),
  approach: t(100),
  researchType: t(100),
  researchDesign: t(200),
  population: t(2000),
  sample: t(2000),
  unitOfAnalysis: t(500),
  generalObjective: t(2000),
  specificObjectives: z.array(z.object({ id: idSchema, text: t(2000) })).max(20),
});

export const indicatorSchema = z.object({ id: idSchema, name: t(300) });
export const dimensionSchema = z.object({ id: idSchema, name: t(300), indicators: z.array(indicatorSchema).max(40) });
export const variableSchema = z.object({
  id: idSchema,
  name: t(300),
  conceptual: t(),
  operational: t(),
  measurementScale: t(100),
  dimensions: z.array(dimensionSchema).max(30),
});

export const SCALE_KINDS = ["likert", "caritas", "imagen", "frecuencia", "importancia", "satisfaccion", "intensidad", "personalizada"] as const;

export const imageDataSchema = z
  .string()
  .max(MAX_IMAGE_CHARS, "La imagen es demasiado grande")
  .regex(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/, "Formato de imagen no permitido");

export const scaleSchema = z.object({
  id: idSchema,
  name: t(200),
  kind: z.enum(SCALE_KINDS),
  imageSize: z.number().int().min(40).max(160),
  options: z
    .array(z.object({ id: idSchema, value: z.number().int(), label: t(200), emoji: t(16).optional(), image: imageDataSchema.optional() }))
    .min(2)
    .max(10),
});

export const questionSchema = z.object({
  id: idSchema,
  indicatorId: z.union([idSchema, z.literal("")]),
  text: t(1000),
  scaleId: idSchema,
  required: z.boolean(),
  aiGenerated: z.boolean(),
  reviewed: z.boolean(),
  justification: t(1500),
});

export const designSchema = z.object({
  layout: z.enum(["clasico", "tarjetas", "visual"]),
  showProgress: z.boolean(),
  showNumbers: z.boolean(),
  showImages: z.boolean().optional(), // ausente = visibles
  presentation: t(),
  instructions: t(),
  thanks: t(),
});

export const consentSchema = z.object({
  title: t(300),
  sections: z.array(z.object({ id: idSchema, heading: t(300), body: t() })).max(30),
  responsible: t(300),
  contact: t(300),
  privacyNotice: t(),
  checkboxLabel: t(600),
  declineLabel: t(300),
  anonymous: z.boolean(),
});

export const INSTRUMENT_TYPES = ["entrevista", "observacion", "documental", "cotejo", "valoracion", "prueba"] as const;

export const instrumentSchema = z.object({
  id: idSchema,
  type: z.enum(INSTRUMENT_TYPES),
  title: t(300),
  fields: z.array(z.object({ id: idSchema, label: t(200), value: t(1000) })).max(30),
  objective: t(),
  instructions: t(),
  levels: z.array(t(100)).max(10),
  mainQuestions: z.array(z.object({ id: idSchema, text: t(1000) })).max(80),
  probingQuestions: z.array(z.object({ id: idSchema, text: t(1000) })).max(80),
  rows: z.array(z.object({ id: idSchema, cells: z.record(z.string(), t(1000)) })).max(150),
  testItems: z
    .array(
      z.object({
        id: idSchema,
        statement: t(1500),
        alternatives: z.array(z.object({ id: idSchema, text: t(600) })).min(2).max(8),
        correctId: z.union([idSchema, z.literal("")]),
        points: z.number().min(0).max(100),
      }),
    )
    .max(100),
  observations: t(),
});

export const coreSchema = z.object({
  config: configSchema,
  variables: z.array(variableSchema).max(20),
  design: designSchema,
  consent: consentSchema,
  instruments: z.array(instrumentSchema).max(30),
  criteria: z.array(z.object({ id: idSchema, name: t(200), description: t(600) })).min(1).max(12),
  maxScore: z.number().int().min(2).max(10),
});

export const questionsSchema = z.array(questionSchema).max(200);
export const scalesSchema = z
  .array(scaleSchema)
  .min(1)
  .max(30)
  .refine((s) => JSON.stringify(s).length <= MAX_SCALES_CHARS, "Las imágenes del proyecto superan el límite de almacenamiento");

export const projectPatchSchema = z.object({
  core: coreSchema.optional(),
  questions: questionsSchema.optional(),
  scales: scalesSchema.optional(),
});

export const snapshotSchema = z.object({
  title: t(300),
  institution: t(300),
  author: t(300),
  isDemo: z.boolean(),
  design: designSchema,
  consent: consentSchema,
  questions: questionsSchema,
  scales: z.array(scaleSchema).max(30),
});

export const reviewSchema = z.object({
  id: idSchema,
  expertName: t(200),
  degree: t(200),
  specialty: t(200),
  date: t(20),
  signature: t(200),
  generalObservations: t(),
  verdict: z.enum(["", "aplicable", "aplicable_con_observaciones", "no_aplicable"]),
  items: z.record(z.string(), z.object({ scores: z.record(z.string(), z.number().min(1).max(10)), observation: t(1000) })),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Escribe tu nombre").max(120),
  email: z.string().trim().toLowerCase().pipe(z.email("Correo no válido").max(200)),
  password: z.string().min(10, "La contraseña debe tener al menos 10 caracteres").max(72),
  code: z.string().trim().min(1, "Escribe el código de invitación").max(200),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Correo no válido")),
  password: z.string().min(1, "Escribe tu contraseña").max(72),
});

export type Config = z.infer<typeof configSchema>;
export type Variable = z.infer<typeof variableSchema>;
export type Scale = z.infer<typeof scaleSchema>;
export type ScaleKind = Scale["kind"];
export type Question = z.infer<typeof questionSchema>;
export type Design = z.infer<typeof designSchema>;
export type Consent = z.infer<typeof consentSchema>;
export type Instrument = z.infer<typeof instrumentSchema>;
export type InstrumentType = Instrument["type"];
export type Core = z.infer<typeof coreSchema>;
export type Snapshot = z.infer<typeof snapshotSchema>;
export type Review = z.infer<typeof reviewSchema>;

export interface Project {
  id: string;
  isDemo: boolean;
  updatedAt: string;
  core: Core;
  questions: Question[];
  scales: Scale[];
}
export interface ProjectSummary {
  id: string;
  title: string;
  isDemo: boolean;
  updatedAt: string;
}
export interface Publication {
  slug: string;
  projectId: string;
  isOpen: boolean;
  publishedAt: string;
  snapshot: Snapshot;
}
export interface SurveyResponse {
  id: string;
  status: "pendiente" | "completa";
  answers: Record<string, number>;
  participantCode: string;
  consentAt: string;
  completedAt: string;
}
