"use client";

import { Download, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useProject } from "@/components/ProjectStore";
import { Field, PageHeader } from "@/components/ui";
import { api } from "@/lib/client";
import { download } from "@/lib/download";
import { uid } from "@/lib/ids";
import type { Review } from "@/lib/types";
import { DISCLAIMER, VERDICTS, evaluationMatrix } from "@/lib/validation";

const blank = (): Review => ({ id: uid("e"), expertName: "", degree: "", specialty: "", date: new Date().toISOString().slice(0, 10), signature: "", generalObservations: "", verdict: "", items: {} });

export default function Validacion() {
  const { project, setCore, flush } = useProject();
  const url = `/api/projects/${project.id}/reviews`;
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [form, setForm] = useState<Review | null>(null);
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

  const change = (p: Partial<Review>) => setForm((f) => { const n = { ...f!, ...p }; localStorage.setItem(draftKey, JSON.stringify(n)); return n; });
  const close = () => { localStorage.removeItem(draftKey); setForm(null); };
  const item = (qid: string) => form!.items[qid] ?? { scores: {}, observation: "" };
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); setError(""); try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } };
  const exp = (format: string, doc: string, ref = "") => run(async () => { if (!(await flush())) throw new Error("No se pudo guardar el proyecto."); await download(`/api/projects/${project.id}/export?format=${format}&doc=${doc}&ref=${ref}`); });
  const matrix = evaluationMatrix(project.core, project.questions, reviews ?? []);
  const max = project.core.maxScore;

  return (
    <>
      <PageHeader title="Juicio de expertos" description="Registra las evaluaciones que te entregue cada experto.">
        <button className="btn-primary" disabled={!!form} onClick={() => setForm(blank())}><Plus className="size-4" /> Nueva evaluación</button>
      </PageHeader>
      <p className="alert-warn mb-4">{DISCLAIMER}</p>
      {error && <p className="alert-error mb-4" role="alert">{error}</p>}
      <details className="card mb-4">
        <summary className="cursor-pointer font-semibold">Criterios de evaluación (editables)</summary>
        <div className="mt-3 space-y-2">
          {project.core.criteria.map((c, i) => (
            <div key={c.id} className="flex flex-wrap gap-2">
              <input className="input w-48" aria-label="Criterio" maxLength={200} value={c.name} onChange={(e) => setCore((d) => { d.criteria[i].name = e.target.value; })} />
              <input className="input min-w-52 flex-1" aria-label="Descripción" maxLength={600} value={c.description} onChange={(e) => setCore((d) => { d.criteria[i].description = e.target.value; })} />
              <button className="icon-btn" aria-label="Eliminar criterio" disabled={project.core.criteria.length === 1} onClick={() => setCore((d) => { d.criteria.splice(i, 1); })}><Trash2 className="size-4" /></button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn-ghost" disabled={project.core.criteria.length >= 12} onClick={() => setCore((d) => { d.criteria.push({ id: uid("k"), name: "Nuevo criterio", description: "" }); })}><Plus className="size-4" /> Criterio</button>
            <label className="text-sm">Puntaje máximo <select className="input inline-block w-20" value={max} onChange={(e) => setCore((d) => { d.maxScore = Number(e.target.value); })}>{[3, 4, 5, 10].map((n) => <option key={n}>{n}</option>)}</select></label>
          </div>
        </div>
      </details>

      {form ? (
        <section className="space-y-3">
          <div className="card grid gap-3 md:grid-cols-2">
            <Field label="Experto/a" maxLength={200} value={form.expertName} onChange={(v) => change({ expertName: v })} />
            <Field label="Grado académico" maxLength={200} value={form.degree} onChange={(v) => change({ degree: v })} />
            <Field label="Especialidad" maxLength={200} value={form.specialty} onChange={(v) => change({ specialty: v })} />
            <Field label="Fecha" type="date" value={form.date} onChange={(v) => change({ date: v })} />
          </div>
          {project.questions.map((q, i) => (
            <div key={q.id} className="card space-y-2">
              <p className="text-sm font-medium">{i + 1}. {q.text}</p>
              <div className="flex flex-wrap gap-3">
                {project.core.criteria.map((c) => (
                  <label key={c.id} className="text-xs" title={c.description}>{c.name}
                    <select className="input mt-1 w-28" value={item(q.id).scores[c.id] ?? ""} onChange={(e) => {
                      const scores = { ...item(q.id).scores };
                      if (e.target.value) scores[c.id] = Number(e.target.value); else delete scores[c.id];
                      change({ items: { ...form.items, [q.id]: { ...item(q.id), scores } } });
                    }}>
                      <option value="">—</option>{Array.from({ length: max }, (_, n) => <option key={n + 1}>{n + 1}</option>)}
                    </select>
                  </label>
                ))}
              </div>
              <input className="input" aria-label={`Observación del ítem ${i + 1}`} placeholder="Observación del ítem" maxLength={1000} value={item(q.id).observation} onChange={(e) => change({ items: { ...form.items, [q.id]: { ...item(q.id), observation: e.target.value } } })} />
            </div>
          ))}
          <div className="card space-y-3">
            <Field label="Observaciones generales" area value={form.generalObservations} onChange={(v) => change({ generalObservations: v })} />
            <label className="block"><span className="label">Dictamen</span>
              <select className="input" value={form.verdict} onChange={(e) => change({ verdict: e.target.value as Review["verdict"] })}>{Object.entries(VERDICTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </label>
            <Field label="Firma (nombre de quien firma; la firma manuscrita va en la ficha impresa)" maxLength={200} value={form.signature} onChange={(v) => change({ signature: v })} />
            <div className="flex gap-2">
              <button className="btn-primary" disabled={busy || !form.expertName.trim()} onClick={() => run(async () => { await api(url, { method: "PUT", body: form }); close(); await load(); })}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Guardar evaluación</button>
              <button className="btn-ghost" onClick={() => { if (confirm("¿Descartar los cambios?")) close(); }}>Cancelar</button>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="space-y-2">
            {reviews === null && <p className="card text-sm">Cargando…</p>}
            {reviews?.length === 0 && <p className="card text-sm text-slate-600">Sin evaluaciones registradas.</p>}
            {reviews?.map((r) => (
              <div key={r.id} className="card flex flex-wrap items-center justify-between gap-2">
                <div><p className="font-semibold">{r.expertName}</p><p className="text-xs text-slate-500">{[r.degree, r.specialty, r.date, VERDICTS[r.verdict]].filter(Boolean).join(" · ")}</p></div>
                <div className="flex flex-wrap gap-2">
                  <button className="btn-ghost" onClick={() => setForm(r)}>Editar</button>
                  <button className="btn-ghost" onClick={() => exp("pdf", "ficha", r.id)}><Download className="size-4" /> Ficha PDF</button>
                  <button className="btn-ghost" onClick={() => exp("docx", "ficha", r.id)}>Word</button>
                  <button className="icon-btn" aria-label="Eliminar evaluación" onClick={() => { if (confirm("¿Eliminar la evaluación?")) void run(async () => { await api(url, { method: "DELETE", body: { reviewId: r.id } }); await load(); }); }}><Trash2 className="size-4" /></button>
                </div>
              </div>
            ))}
          </section>
          <div className="my-4 flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={() => exp("pdf", "ficha")}><Download className="size-4" /> Ficha en blanco (PDF)</button>
            <button className="btn-ghost" onClick={() => exp("docx", "ficha")}>Ficha en blanco (Word)</button>
            <button className="btn-ghost" onClick={() => exp("xlsx", "matriz")}>Matriz (Excel)</button>
          </div>
          <h2 className="mb-2 font-semibold">Matriz de evaluación</h2>
          <div className="card overflow-x-auto p-0">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-olive-100"><tr>{matrix.head.map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
              <tbody>{matrix.rows.map((row, i) => <tr key={i} className="border-t border-black/5">{row.map((c, j) => <td key={j} className="p-2 align-top">{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
