// Flujo completo contra la app compilada (npm run build) y el simulador de n8n.
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import type { Server } from "node:http";
import { SignJWT } from "jose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSimulator, serve } from "../scripts/n8n-sim.mjs";
import { demoProject } from "@/lib/demo";

const APP = "http://127.0.0.1:3217";
const SECRET = "secreto-e2e";
const AUTH = "e2e-auth-secret-de-al-menos-32-caracteres";
const sim = createSimulator({ dir: process.env.N8N_DIR ?? "n8n" });
let server: Server, next: ChildProcess;
const p = demoProject();
const cookie = async (userId: string) =>
  `it_session=${await new SignJWT({ userId, name: "E2E", email: "e2e@x.test" }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("1h").sign(new TextEncoder().encode(AUTH))}`;
let owner = "", other = "";

async function req(path: string, opts: { method?: string; body?: unknown; as?: string } = {}) {
  const res = await fetch(APP + path, { method: opts.method ?? "GET", redirect: "manual", headers: { cookie: opts.as ?? "", "content-type": "application/json" }, body: opts.body ? JSON.stringify(opts.body) : undefined });
  return res;
}

describe.skipIf(!existsSync(".next/BUILD_ID"))("flujo completo", () => {
  beforeAll(async () => {
    server = await serve(sim, { port: 5799, secret: SECRET });
    next = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", "3217", "-H", "127.0.0.1"], {
      env: { ...process.env, NODE_ENV: "production", N8N_BASE_URL: "http://127.0.0.1:5799", N8N_WEBHOOK_SECRET: SECRET, AUTH_SECRET: AUTH }, stdio: "ignore",
    });
    for (let i = 0; i < 100; i++) {
      if (await fetch(APP + "/login").then((r) => r.ok, () => false)) break;
      await new Promise((r) => setTimeout(r, 300));
    }
    owner = await cookie("u-owner");
    other = await cookie("u-other");
    await sim.run("it-proyectos", { action: "create", payload: { userId: "u-owner", projectId: p.id, title: p.core.config.title, isDemo: true, core: JSON.stringify(p.core), questions: "[]", scales: JSON.stringify(p.scales), modifiedAt: new Date().toISOString() } });
  });
  afterAll(() => { next?.kill(); server?.close(); });

  it("protege rutas privadas", async () => {
    // sin cookie se entra al panel como invitado nuevo
    const first = await req("/panel");
    expect(first.status).toBe(200);
    expect(first.headers.get("set-cookie")).toContain("it_session=");
    expect((await req("/login")).headers.get("location")).toContain("/panel");
    const guest = first.headers.get("set-cookie")!.split(";")[0];
    expect((await req(`/api/projects/${p.id}`, { as: guest })).status).toBe(404);
    expect((await req(`/api/projects/${p.id}`)).status).toBe(401);
    expect((await req(`/api/projects/${p.id}`, { as: other })).status).toBe(404);
  });

  it("renderiza todas las páginas del proyecto", async () => {
    for (const path of ["/panel", "/proyectos/nuevo", ...["configuracion", "variables", "preguntas", "escalas", "diseno", "consentimiento", "vista-previa", "instrumentos", "validacion", "exportar", "resultados"].map((s) => `/proyectos/${p.id}/${s}`)]) {
      const res = await req(path, { as: owner });
      expect(res.status, path).toBe(200);
      expect(await res.text(), path).toContain("Menacho Torres Zaida");
    }
  });

  it("crear -> generar -> publicar -> responder -> resultados -> exportar", async () => {
    const base = `/api/projects/${p.id}`;
    // guardar y recuperar
    expect((await req(base, { method: "PATCH", as: owner, body: { questions: p.questions } })).status).toBe(200);
    expect((await (await req(base, { as: owner })).json()).questions).toHaveLength(p.questions.length);
    // generar con IA (simulada)
    const gen = await (await req(`${base}/generate`, { method: "POST", as: owner, body: { indicatorId: p.questions[0].indicatorId, scaleId: p.scales[0].id, count: 2 } })).json();
    expect(gen.items).toHaveLength(2);
    const rev = await (await req(`${base}/review-item`, { method: "POST", as: owner, body: { text: "El trato es amable y rápido.", indicatorId: "" } })).json();
    expect(rev.tieneProblemas).toBe(true);
    // publicar
    const pubRes = await req(`${base}/publication`, { method: "POST", as: owner, body: { action: "publish" } });
    expect(pubRes.status).toBe(200);
    const slug = (await pubRes.json()).publication.slug;
    expect((await req(`/encuesta/${slug}`)).status).toBe(200);
    // responder
    const pub = `/api/public/${slug}`;
    expect((await req(`${pub}/start`, { method: "POST", body: { accepted: false } })).status).toBe(400);
    const { responseId } = await (await req(`${pub}/start`, { method: "POST", body: { accepted: true } })).json();
    await req(`${pub}/start`, { method: "POST", body: { accepted: true } });
    expect((await req(`${pub}/submit`, { method: "POST", body: { responseId, answers: {} } })).status).toBe(400);
    const answers = Object.fromEntries(p.questions.map((q) => [q.id, 5]));
    expect((await req(`${pub}/submit`, { method: "POST", body: { responseId, answers } })).status).toBe(200);
    expect((await req(`${pub}/submit`, { method: "POST", body: { responseId, answers } })).status).toBe(409);
    // resultados
    const { results } = await (await req(`${base}/publication`, { as: owner })).json();
    expect([results.participants, results.completed, results.pending]).toEqual([2, 1, 1]);
    expect((await req(`${base}/results/export?format=csv`, { as: other })).status).toBe(404);
    for (const f of ["csv", "xlsx"]) expect((await req(`${base}/results/export?format=${f}`, { as: owner })).status).toBe(200);
    for (const f of ["pdf", "docx", "xlsx", "csv", "html"]) {
      const res = await req(`${base}/export?format=${f}&doc=survey`, { as: owner });
      expect(res.status, f).toBe(200);
      expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(200);
    }
    // juicio de expertos
    const review = { id: "e1", expertName: "Experto de prueba", degree: "", specialty: "", date: "2026-01-01", signature: "", generalObservations: "", verdict: "aplicable", items: { [p.questions[0].id]: { scores: { claridad: 4 }, observation: "ok" } } };
    expect((await req(`${base}/reviews`, { method: "PUT", as: owner, body: review })).status).toBe(200);
    expect((await (await req(`${base}/reviews`, { as: owner })).json()).reviews).toHaveLength(1);
    expect((await req(`${base}/export?format=pdf&doc=ficha&ref=e1`, { as: owner })).status).toBe(200);
    expect((await req(`${base}/export?format=xlsx&doc=matriz`, { as: owner })).status).toBe(200);
    // cerrar
    await req(`${base}/publication`, { method: "POST", as: owner, body: { action: "close" } });
    expect((await req(`${pub}/start`, { method: "POST", body: { accepted: true } })).status).toBe(409);
  });
});
