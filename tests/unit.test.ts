import { newProject } from "@/lib/defaults";
import { STEPS, fixFor, progress } from "@/lib/guide";
import { describe, expect, it } from "vitest";
import { COMBINED, WORKFLOWS } from "../scripts/build-n8n.mjs";
import { readFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { createSimulator } from "../scripts/n8n-sim.mjs";
import { demoProject } from "@/lib/demo";
import { operationalMatrix } from "@/lib/matrix";
import { defaultScales, coherenceWarning, makeScale } from "@/lib/scales";
import { computeResults, safeCell, validateAnswers } from "@/lib/stats";
import { publishProblems, toSnapshot } from "@/lib/trace";
import { coreSchema, questionsSchema, scalesSchema, snapshotSchema } from "@/lib/types";
import { instrumentBlocks, operationalBlocks, reviewBlocks, surveyBlocks } from "@/lib/export/blocks";
import { toDocx } from "@/lib/export/docx";
import { toHtml } from "@/lib/export/html";
import { toPdf } from "@/lib/export/pdf";
import { operationalSheet, questionRows, toXlsx } from "@/lib/export/sheets";
import { SPECS, newInstrument } from "@/lib/instruments";
import { INSTRUMENT_TYPES } from "@/lib/types";

const demo = { ...demoProject(), updatedAt: new Date().toISOString() };
// PNG válido de 2x2 generado en la prueba
const chunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};
const ihdr = Buffer.from([0, 0, 0, 2, 0, 0, 0, 2, 8, 2, 0, 0, 0]);
const PNG = "data:image/png;base64," + Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(Buffer.alloc(14))), chunk("IEND", Buffer.alloc(0))]).toString("base64");

describe("matriz de operacionalización", () => {
  it("tiene una fila por indicador, celdas combinadas que cuadran y todos los ítems", async () => {
    const m = operationalMatrix(demo.core.variables, demo.questions);
    expect(m.rows).toHaveLength(demo.core.variables.flatMap((v) => v.dimensions.flatMap((d) => d.indicators)).length);
    for (const col of [0, 3]) expect(m.spans.reduce((a, r) => a + r[col], 0)).toBe(m.rows.length);
    expect(m.rows.flatMap((r) => (r[5] ? r[5].split(", ") : []))).toHaveLength(demo.questions.filter((q) => q.indicatorId).length);
    expect((await toDocx(operationalBlocks(demo), { landscape: true })).subarray(0, 2).toString()).toBe("PK");
    expect(toPdf(operationalBlocks(demo), { landscape: true }).subarray(0, 4).toString()).toBe("%PDF");
    expect((await toXlsx([operationalSheet(demo)])).subarray(0, 2).toString()).toBe("PK");
  });
});

describe("dominio", () => {
  it("la demostración es válida, publicable y sin respuestas", () => {
    coreSchema.parse(demo.core);
    questionsSchema.parse(demo.questions);
    scalesSchema.parse(demo.scales);
    snapshotSchema.parse(toSnapshot(demo));
    expect(publishProblems(demo)).toEqual([]);
  });
  it("crea escalas personalizadas de 3, 4, 5 y 7 puntos", () => {
    for (const n of [3, 4, 5, 7]) expect(makeScale("personalizada", n).options).toHaveLength(n);
  });
  it("advierte escalas incoherentes", () => {
    const [likert, , freq] = defaultScales();
    expect(coherenceWarning("¿Con qué frecuencia usa el servicio?", likert)).toBeTruthy();
    expect(coherenceWarning("¿Con qué frecuencia usa el servicio?", freq)).toBeNull();
  });
  it("calcula resultados y valida respuestas", () => {
    const snap = toSnapshot(demo);
    const answers = Object.fromEntries(snap.questions.map((q) => [q.id, 4]));
    expect(validateAnswers(snap, answers)).toBeNull();
    expect(validateAnswers(snap, {})).toMatch(/obligatorias/);
    expect(validateAnswers(snap, { ...answers, [snap.questions[0].id]: 99 })).toBeTruthy();
    const r = computeResults(snap, [
      { id: "a", status: "completa", answers, participantCode: "", consentAt: "", completedAt: "" },
      { id: "b", status: "pendiente", answers: {}, participantCode: "", consentAt: "", completedAt: "" },
    ]);
    expect([r.participants, r.completed, r.pending]).toEqual([2, 1, 1]);
    expect(r.questions[0].options[3]).toMatchObject({ count: 1, percent: 100 });
  });
  it("neutraliza fórmulas en hojas de cálculo", () => {
    expect(safeCell("=1+1")).toBe("'=1+1");
  });
});

describe("exportaciones", () => {
  const image = makeScale("imagen", 3);
  image.options.forEach((o) => (o.image = PNG));
  const p = structuredClone(demo);
  p.scales.push(image);
  p.questions[0].scaleId = image.id;
  p.core.instruments = INSTRUMENT_TYPES.map((t) => {
    const i = newInstrument(t);
    if (SPECS[t].columns.length) i.rows = [{ id: "w1", cells: { criterio: "Criterio de prueba" } }];
    if (SPECS[t].test) i.testItems = [{ id: "t1", statement: "¿2+2?", alternatives: [{ id: "a1", text: "3" }, { id: "a2", text: "4" }], correctId: "a2", points: 2 }];
    return i;
  });
  it("genera PDF, Word, Excel y HTML del cuestionario", async () => {
    expect(toPdf(surveyBlocks(p)).subarray(0, 4).toString()).toBe("%PDF");
    expect((await toDocx(surveyBlocks(p))).subarray(0, 2).toString()).toBe("PK");
    expect((await toXlsx([{ name: "P", rows: questionRows(p) }])).subarray(0, 2).toString()).toBe("PK");
    expect(toHtml(p)).toContain("NO envía");
    expect(toHtml(p)).not.toContain("fetch(");
  });
  it("genera cada tipo de instrumento y la ficha de expertos", async () => {
    for (const i of p.core.instruments) {
      expect(toPdf(instrumentBlocks(p, i)).length).toBeGreaterThan(500);
      expect((await toDocx(instrumentBlocks(p, i))).length).toBeGreaterThan(500);
    }
    expect(toPdf(reviewBlocks(p)).length).toBeGreaterThan(500);
  });
});

describe("flujos n8n", () => {
  it("los JSON de /n8n están actualizados", () => {
    for (const [file, wf] of Object.entries(WORKFLOWS)) expect(JSON.parse(readFileSync(`n8n/${file}.json`, "utf8"))).toEqual(JSON.parse(JSON.stringify(wf)));
  });
  it("el archivo todo en uno está actualizado y no repite nombres", () => {
    expect(JSON.parse(readFileSync("n8n/todo-en-uno/instrumento-tesis.json", "utf8"))).toEqual(JSON.parse(JSON.stringify(COMBINED)));
    const names = COMBINED.nodes.map((n: { name: string }) => n.name);
    expect(new Set(names).size).toBe(names.length);
  });
  it("todos los webhooks exigen el encabezado secreto", () => {
    for (const wf of Object.values(WORKFLOWS) as { nodes: { type: string; parameters: Record<string, unknown> }[] }[])
      for (const n of wf.nodes.filter((n) => n.type.endsWith(".webhook"))) expect(n.parameters.authentication).toBe("headerAuth");
  });
  it.each(["n8n", "n8n/todo-en-uno"])("aíslan proyectos entre usuarios y evitan duplicados (%s)", async (dir) => {
    const sim = createSimulator({ dir });
    const call = (path: string, action: string, payload: object) => sim.run(path, { action, payload });
    const user = { userId: "u1", email: "a@x.test", name: "A", passwordHash: "h", registeredAt: "now" };
    expect((await call("it-auth", "create", user)).ok).toBe(true);
    expect((await call("it-auth", "create", user)).status).toBe(409);
    expect((await call("it-auth", "find", { email: "no@x.test" })).data).toBeNull();
    const project = { userId: "u1", projectId: "p1", title: "T", isDemo: false, core: "{}", questions: "[]", scales: "[]", modifiedAt: "1" };
    await call("it-proyectos", "create", project);
    expect((await call("it-proyectos", "get", { userId: "u2", projectId: "p1" })).status).toBe(404);
    expect((await call("it-proyectos", "update", { userId: "u2", projectId: "p1", core: "x" })).status).toBe(404);
    expect((await call("it-proyectos", "delete", { userId: "u2", projectId: "p1" })).status).toBe(404);
    for (const [path, action] of [["it-resultados", "list"], ["it-validacion", "list"], ["it-encuesta", "publish"]])
      expect((await call(path, action, { userId: "u2", projectId: "p1" })).ok).toBe(false);
    await call("it-proyectos", "update", { userId: "u1", projectId: "p1", title: null, core: null, questions: "[1]", scales: null, modifiedAt: "2" });
    expect((await call("it-proyectos", "get", { userId: "u1", projectId: "p1" })).data).toMatchObject({ core: "{}", questions: "[1]", updatedAt: "2" });
    expect((await call("it-proyectos", "usage", {})).data.bytes).toBeGreaterThan(0);
    expect((await call("it-proyectos", "delete", { userId: "u1", projectId: "p1" })).ok).toBe(true);
    expect((await call("it-proyectos", "list", { userId: "u1" })).data).toEqual([]);
  });
});

describe("recorrido guiado", () => {
  it("marca lo que falta en un proyecto nuevo y lo completa la demostración", () => {
    const empty = progress(newProject("Mi tesis"));
    expect([empty.done, empty.next?.slug]).toEqual([0, "configuracion"]);
    const demo = demoProject();
    expect(STEPS.find((s) => s.slug === "variables")!.missing!(demo)).toEqual([]);
    expect(STEPS.find((s) => s.slug === "configuracion")!.missing!(demo)).toEqual([]);
  });
  it("lleva cada problema de publicación a su pantalla", () => {
    expect(fixFor("Completa responsable y contacto en el consentimiento.").slug).toBe("consentimiento");
    expect(fixFor("Hay una escala de imágenes en uso con opciones sin imagen.").slug).toBe("escalas");
    expect(fixFor("Hay preguntas sin texto.").slug).toBe("preguntas");
  });
});
