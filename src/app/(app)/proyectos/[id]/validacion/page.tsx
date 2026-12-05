"use client";

import { ArrowLeft, ArrowRight, Download, Info, Loader2, Plus, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useProject } from "@/components/ProjectStore";
import { Field, Modal, PageHeader, Tabs } from "@/components/ui";
import { api } from "@/lib/client";
import { download } from "@/lib/download";
import { uid } from "@/lib/ids";
import type { Review } from "@/lib/types";
import { DISCLAIMER, VERDICTS, evaluationMatrix } from "@/lib/validation";

const blank = (): Review => ({ id: uid("e"), expertName: "", degree: "", specialty: "", date: new Date().toISOString().slice(0, 10), signature: "", generalObservations: "", verdict: "", items: {} });
const VERDICT_DOT: Record<Review["verdict"], string> = { "": "bg-slate-300", aplicable: "bg-green-600", aplicable_con_observaciones: "bg-amber-500", no_aplicable: "bg-red-600" };
type View = "evaluaciones" | "matriz" | "criterios";
const STEPS = ["experto", "calificacion", "dictamen"] as const;

export default function Validacion() {
  const { project, setCore, flush } = useProject();
  const url = `/api/projects/${project.id}/reviews`;
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [form, setForm] = useState<Review | null>(null);
  const [view, setView] = useState<View>("evaluaciones");
  const [step, setStep] = useState<(typeof STEPS)[number]>("experto");
  const [about, setAbout] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const draftKey = `it-review-${project.id}`;

  const load = useCallback(() => api<{ reviews: Review[] }>(url).then((r) => setReviews(r.reviews)).catch((e) => setError(e.message)), [url]);
  useEffect(() => {
    void load();
    try {
      const d = localStorage.getItem(draftKey);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (d) setForm(JSON.parse(d));
    } catch { localStorage.removeItem(draftKey); }
  }, [load, draftKey]);

  const edit = (r: Review) => { setStep("experto"); setForm(r); };
  const change = (p: Partial<Review>) => setForm((f) => { const n = { ...f!, ...p }; localStorage.setItem(draftKey, JSON.stringify(n)); return n; });
  const close = () => { localStorage.removeItem(draftKey); setForm(null); };
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); setError(""); try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } };
  const exp = (format: string, doc: string, ref = "") => run(async () => { if (!(await flush())) throw new Error("No se pudo guardar el proyecto."); await download(`/api/projects/${project.id}/export?format=${format}&doc=${doc}&ref=${ref}`); });
  const { criteria, maxScore: max } = project.core;
  const matrix = evaluationMatrix(project.core, project.questions, reviews ?? []);
  const rated = (r: Review) => project.questions.filter((q) => criteria.every((c) => r.items[q.id]?.scores[c.id] !== undefined)).length;
  const total = project.questions.length;
  const item = (qid: string) => form!.items[qid] ?? { scores: {}, observation: "" };
  const score = (qid: string, cid: string, n: number) => {
    const scores = { ...item(qid).scores };
    if (scores[cid] === n) delete scores[cid]; else scores[cid] = n;
    change({ items: { ...form!.items, [qid]: { ...item(qid), scores } } });
  };
  const at = STEPS.indexOf(step);

  return (
    <>
      <PageHeader title={form ? (form.expertName.trim() ? `Evaluación de ${form.expertName}` : "Nueva evaluación") : "Juicio de expertos"} description="Registra las evaluaciones que te entregue cada experto.">
        {!form && <button className="btn-primary" onClick={() => edit(blank())}><Plus className="size-4" /> Nueva evaluación</button>}
      </PageHeader>
      <p className="mb-5 flex flex-wrap items-center gap-x-2 text-sm text-slate-600">
        <Info aria-hidden className="size-4 text-amber-700" /> <span>Una ficha de experto <strong>no valida por sí sola</strong> el instrumento.</span>
        <button className="btn-text" onClick={() => setAbout(true)}>Más información</button>
      </p>
      {about && <Modal title="Alcance del juicio de expertos" onClose={() => setAbout(false)}><p className="text-sm text-slate-700">{DISCLAIMER}</p></Modal>}
      {error && <p className="alert-error mb-4" role="alert">{error}</p>}

      {form ? (
        <>
          <Tabs label="Partes de la evaluación" value={step} onChange={(v) => setStep(v as typeof step)} tabs={[
            { id: "experto", label: "Experto", hint: form.expertName.trim() || "Falta el nombre", done: !!form.expertName.trim() },
            { id: "calificacion", label: "Calificación", hint: `${rated(form)} de ${total} ítems`, done: !!total && rated(form) === total, progress: total ? rated(form) / total : 0 },
            { id: "dictamen", label: "Dictamen", hint: form.verdict === "aplicable_con_observaciones" ? "Con observaciones" : VERDICTS[form.verdict], done: !!form.verdict },
          ]} />
          <section key={step} role="tabpanel" className="animate-slide">
            {step === "experto" && (
              <div className="grid gap-5 md:grid-cols-2">
                <Field required label="Experto/a" maxLength={200} value={form.expertName} onChange={(v) => change({ expertName: v })} />
                <Field label="Grado académico" maxLength={200} value={form.degree} onChange={(v) => change({ degree: v })} />
                <Field label="Especialidad" maxLength={200} value={form.specialty} onChange={(v) => change({ specialty: v })} />
                <Field label="Fecha" type="date" value={form.date} onChange={(v) => change({ date: v })} />
              </div>
            )}
            {step === "calificacion" && (!total ? (
              <p className="py-8 text-center text-sm text-slate-600">No hay preguntas para calificar. <Link className="font-semibold underline" href={`/proyectos/${project.id}/preguntas`}>Ir a Preguntas</Link></p>
            ) : (
              <>
                <p className="mb-3 text-sm text-slate-600">Puntúa de 1 a {max}. Toca otra vez un número para borrarlo.</p>
                <ol className="border-y border-slate-300">
                  {project.questions.map((q, i) => (
                    <li key={q.id} className="flex gap-3 border-t border-slate-200 py-5 first:border-t-0">
                      <span aria-hidden className="w-10 shrink-0 text-right text-2xl font-light tabular-nums leading-7 text-slate-400">{String(i + 1).padStart(2, "0")}</span>
                      <div className="min-w-0 flex-1">
                        <p className="pt-0.5 font-medium">{q.text || "(sin texto)"}</p>
                        <div className="mt-2 divide-y divide-slate-100">
                          {criteria.map((c) => (
                            <div key={c.id} role="group" aria-label={`${c.name}, ítem ${i + 1}`} className="flex flex-wrap items-center justify-between gap-2 py-2">
                              <div className="min-w-40 flex-1"><p className="text-sm font-semibold">{c.name}</p><p className="text-xs text-slate-500">{c.description}</p></div>
                              <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
                                {Array.from({ length: max }, (_, k) => k + 1).map((n) => {
                                  const on = item(q.id).scores[c.id] === n;
                                  return <button key={n} type="button" aria-pressed={on} onClick={() => score(q.id, c.id, n)} className={`size-8 cursor-pointer rounded-lg text-sm font-semibold tabular-nums transition focus-visible:outline-2 focus-visible:outline-violet-500 ${on ? "bg-olive-600 text-white shadow-sm" : "text-slate-600 hover:bg-white"}`}>{n}</button>;
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                        <input className="input-line mt-2 text-sm" aria-label={`Observación del ítem ${i + 1}`} placeholder="Observación del ítem (opcional)" maxLength={1000} value={item(q.id).observation} onChange={(e) => change({ items: { ...form.items, [q.id]: { ...item(q.id), observation: e.target.value } } })} />
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            ))}
            {step === "dictamen" && (
              <div className="space-y-6">
                <fieldset>
                  <legend className="label">Dictamen</legend>
                  <div className="divide-y divide-slate-200 border-y border-slate-200">
                    {(Object.entries(VERDICTS) as [Review["verdict"], string][]).map(([k, v]) => (
                      <label key={k} className="flex cursor-pointer items-center gap-3 py-3 text-sm hover:bg-slate-50">
                        <input type="radio" name="dictamen" className="size-4 accent-olive-600" checked={form.verdict === k} onChange={() => change({ verdict: k })} />
                        <span aria-hidden className={`size-2 rounded-full ${VERDICT_DOT[k]}`} />{v}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Field label="Observaciones generales" area value={form.generalObservations} onChange={(v) => change({ generalObservations: v })} />
                <Field label="Firma (nombre de quien firma; la firma manuscrita va en la ficha impresa)" maxLength={200} value={form.signature} onChange={(v) => change({ signature: v })} />
              </div>
            )}
          </section>
          <div className="sticky bottom-0 z-20 -mx-4 mt-8 flex flex-wrap items-center gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:-mx-8 sm:px-8">
            <button className="btn-text mr-auto" onClick={() => { if (confirm("¿Descartar los cambios?")) close(); }}>Cancelar</button>
            {!form.expertName.trim() && <span className="text-sm text-amber-800">Escribe el nombre del experto para guardar</span>}
            {at > 0 && <button className="btn-ghost" onClick={() => setStep(STEPS[at - 1])}><ArrowLeft className="size-4" /> Anterior</button>}
            {at < STEPS.length - 1 && <button className="btn-ghost" onClick={() => setStep(STEPS[at + 1])}>Continuar <ArrowRight className="size-4" /></button>}
            <button className="btn-primary" disabled={busy || !form.expertName.trim()} onClick={() => run(async () => { await api(url, { method: "PUT", body: form }); close(); await load(); })}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Guardar evaluación</button>
          </div>
        </>
      ) : (
        <>
          <Tabs label="Vistas del juicio de expertos" value={view} onChange={(v) => setView(v as View)} tabs={[
            { id: "evaluaciones", label: "Evaluaciones", hint: reviews ? `${reviews.length} registradas` : "Cargando…" },
            { id: "matriz", label: "Matriz de resultados", hint: "Promedios por ítem" },
            { id: "criterios", label: "Criterios", hint: `${criteria.length} · puntaje máximo ${max}` },
          ]} />
          {view === "evaluaciones" && (
            <section role="tabpanel" className="animate-fade">
              {reviews === null ? <p className="py-8 text-center text-sm text-slate-600">Cargando…</p>
                : !reviews.length ? (
                  <div className="py-10 text-center">
                    <p className="text-lg font-semibold">Todavía no hay evaluaciones</p>
                    <p className="mx-auto max-w-md text-sm text-slate-600">Entrega la ficha en blanco a cada experto y registra aquí lo que te devuelva.</p>
                  </div>
                ) : (
                  <ul className="border-y border-slate-300">
                    {reviews.map((r) => (
                      <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200 py-4 first:border-t-0">
                        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-olive-100 text-sm font-bold text-olive-900">{r.expertName.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</span>
                        <div className="min-w-52 flex-1">
                          <p className="font-semibold">{r.expertName}</p>
                          <p className="text-xs text-slate-500">{[r.degree, r.specialty, r.date].filter(Boolean).join(" · ")}</p>
                          <p className="mt-1 flex flex-wrap items-center gap-x-4 text-xs text-slate-700"><span className="flex items-center gap-1.5"><span aria-hidden className={`size-2 rounded-full ${VERDICT_DOT[r.verdict]}`} />{VERDICTS[r.verdict]}</span><span>{rated(r)} de {total} ítems calificados</span></p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button className="btn-ghost" onClick={() => edit(r)}>Editar</button>
                          <button className="btn-text" disabled={busy} aria-label={`Descargar ficha de ${r.expertName} en PDF`} onClick={() => exp("pdf", "ficha", r.id)}><Download className="size-4" /> PDF</button>
                          <button className="btn-text" disabled={busy} aria-label={`Descargar ficha de ${r.expertName} en Word`} onClick={() => exp("docx", "ficha", r.id)}><Download className="size-4" /> Word</button>
                          <button className="icon-btn hover:bg-red-50 hover:text-red-700" aria-label={`Eliminar evaluación de ${r.expertName}`} onClick={() => { if (confirm("¿Eliminar la evaluación?")) void run(async () => { await api(url, { method: "DELETE", body: { reviewId: r.id } }); await load(); }); }}><Trash2 className="size-4" /></button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl bg-slate-100 px-5 py-3">
                <p className="mr-auto text-sm font-semibold">Ficha en blanco para entregar</p>
                <button className="btn-ghost" disabled={busy} onClick={() => exp("pdf", "ficha")}><Download className="size-4" /> PDF</button>
                <button className="btn-ghost" disabled={busy} onClick={() => exp("docx", "ficha")}><Download className="size-4" /> Word</button>
              </div>
            </section>
          )}
          {view === "matriz" && (
            <section role="tabpanel" className="animate-fade">
              <div className="mb-3 flex justify-end"><button className="btn-ghost" disabled={busy} onClick={() => exp("xlsx", "matriz")}><Download className="size-4" /> Descargar en Excel</button></div>
              <div className="overflow-x-auto border-y border-slate-300">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600"><tr>{matrix.head.map((h, j) => <th key={j} className={`px-3 py-2 ${j > 1 ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
                  <tbody>
                    {matrix.rows.map((row, i) => <tr key={i} className="border-t border-slate-200 align-top">{row.map((c, j) => <td key={j} className={`px-3 py-3 ${j > 1 ? "text-right tabular-nums" : j ? "min-w-56" : "text-slate-500"} ${j === row.length - 2 ? "bg-olive-50 font-bold" : ""}`}>{c}</td>)}</tr>)}
                    {!matrix.rows.length && <tr><td className="px-3 py-4 text-slate-500" colSpan={matrix.head.length}>Sin preguntas.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {view === "criterios" && (
            <section role="tabpanel" className="animate-fade">
              <ol className="border-y border-slate-300">
                {criteria.map((c, i) => (
                  <li key={c.id} className="flex items-start gap-3 border-t border-slate-200 py-4 first:border-t-0">
                    <span aria-hidden className="w-8 shrink-0 text-right text-xl font-light tabular-nums text-slate-400">{i + 1}</span>
                    <div className="grid min-w-0 flex-1 gap-x-5 gap-y-1 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                      <input className="input-line font-semibold" aria-label={`Nombre del criterio ${i + 1}`} maxLength={200} value={c.name} onChange={(e) => setCore((d) => { d.criteria[i].name = e.target.value; })} />
                      <input className="input-line text-sm" aria-label={`Descripción del criterio ${i + 1}`} placeholder="¿Qué debe revisar el experto?" maxLength={600} value={c.description} onChange={(e) => setCore((d) => { d.criteria[i].description = e.target.value; })} />
                    </div>
                    <button className="icon-btn hover:bg-red-50 hover:text-red-700" aria-label={`Eliminar criterio ${c.name}`} disabled={criteria.length === 1} onClick={() => setCore((d) => { d.criteria.splice(i, 1); })}><Trash2 className="size-4" /></button>
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <button className="btn-text" disabled={criteria.length >= 12} onClick={() => setCore((d) => { d.criteria.push({ id: uid("k"), name: "Nuevo criterio", description: "" }); })}><Plus className="size-4" /> Agregar criterio</button>
                <label className="flex items-center gap-2 text-sm">Puntaje máximo <select className="input w-20" value={max} onChange={(e) => setCore((d) => { d.maxScore = Number(e.target.value); })}>{[...new Set([3, 4, 5, 10, max])].sort((a, b) => a - b).map((n) => <option key={n}>{n}</option>)}</select></label>
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
