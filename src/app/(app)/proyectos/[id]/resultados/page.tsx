"use client";

/* eslint-disable @next/next/no-img-element */
import { Copy, Download, ExternalLink, Loader2, RefreshCw, Send } from "lucide-react";
import QRCode from "qrcode";
import { useCallback, useEffect, useState } from "react";
import { Problems } from "@/components/Guide";
import { useProject } from "@/components/ProjectStore";
import { PageHeader } from "@/components/ui";
import { api } from "@/lib/client";
import type { Results } from "@/lib/stats";
import { publishProblems } from "@/lib/trace";
import type { Publication } from "@/lib/types";

type Data = { publication: Publication | null; results: Results | null };
const COLORS = ["#b91c1c", "#ea580c", "#ca8a04", "#7d8a3c", "#15803d", "#7c3aed", "#4c1d95"];

export default function Resultados() {
  const { project, flush } = useProject();
  const base = `/api/projects/${project.id}`;
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const load = useCallback(async () => {
    try { setData(await api<Data>(`${base}/publication`)); setError(""); } catch (e) { setError((e as Error).message); }
  }, [base]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);
  const pub = data?.publication;
  const link = pub ? `${window.location.origin}/encuesta/${pub.slug}` : "";
  useEffect(() => { if (link) void QRCode.toDataURL(link, { width: 480, margin: 1 }).then(setQr); }, [link]);

  const act = async (action: "publish" | "open" | "close") => {
    if (action === "publish" && data?.results?.participants && !confirm("Ya hay respuestas. Al actualizar el cuestionario, las respuestas a preguntas eliminadas u opciones cambiadas dejarán de contarse o cambiarán de significado. ¿Continuar?")) return;
    setBusy(true); setError("");
    try {
      if (!(await flush())) throw new Error("No se pudo guardar el proyecto.");
      await api(`${base}/publication`, { method: "POST", body: { action } });
      await load();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const problems = publishProblems(project);
  const r = data?.results;

  return (
    <>
      <PageHeader title="Publicar y resultados" description="Solo se muestran respuestas reales recibidas por el enlace público.">
        <button className="btn-ghost" onClick={() => void load()}><RefreshCw className="size-4" /> Actualizar datos</button>
      </PageHeader>
      {error && <p className="alert-error mb-4" role="alert">{error}</p>}
      {!data ? <p className="card text-sm">Cargando…</p> : (
        <>
          <section className="card mb-4 space-y-3">
            <Problems id={project.id} problems={problems} />
            {!!problems.length && <p className="text-sm text-slate-600">Para publicar, primero corrige {problems.length === 1 ? "1 pendiente" : `${problems.length} pendientes`}.</p>}
            {!pub && !problems.length && <p className="alert-info">Todo listo. Al publicar se crea un enlace y un código QR para compartir; podrás cerrar la encuesta cuando quieras.</p>}
            <div className="flex flex-wrap items-center gap-2">
              <button className="btn-primary" disabled={busy || !!problems.length} onClick={() => act("publish")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} {pub ? "Actualizar publicación" : "Publicar encuesta"}</button>
              {pub && <button className={pub.isOpen ? "btn-danger" : "btn-violet"} disabled={busy} onClick={() => act(pub.isOpen ? "close" : "open")}>{pub.isOpen ? "Cerrar encuesta" : "Abrir encuesta"}</button>}
              {pub && <span className={`badge ${pub.isOpen ? "bg-green-100 text-green-800" : "bg-slate-200 text-slate-700"}`}>{pub.isOpen ? "Abierta" : "Cerrada"}</span>}
            </div>
            {pub && (
              <div className="flex flex-col gap-4 sm:flex-row">
                {qr && <img src={qr} alt="Código QR de la encuesta" className="size-40 rounded-xl border" />}
                <div className="min-w-0 flex-1 space-y-2">
                  <span className="label">Enlace público</span>
                  <input className="input" readOnly value={link} aria-label="Enlace público" onFocus={(e) => e.target.select()} />
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-ghost" onClick={() => void navigator.clipboard.writeText(link).then(() => setCopied(true), () => setError("No se pudo copiar; selecciona el enlace."))}><Copy className="size-4" /> {copied ? "Copiado" : "Copiar"}</button>
                    <a className="btn-ghost" href={link} target="_blank" rel="noreferrer"><ExternalLink className="size-4" /> Abrir</a>
                    {qr && <a className="btn-ghost" href={qr} download="qr-encuesta.png"><Download className="size-4" /> Descargar QR</a>}
                  </div>
                  <p className="text-xs text-slate-500">Publicado: {new Date(pub.publishedAt).toLocaleString("es-PE")}. Los cambios posteriores no se ven hasta actualizar la publicación.</p>
                </div>
              </div>
            )}
          </section>
          {r && (
            <>
              <div className="mb-4 grid grid-cols-3 gap-3">
                {([["Participantes", r.participants], ["Completas", r.completed], ["Pendientes", r.pending]] as const).map(([label, v]) => (
                  <div key={label} className="card"><p className="text-2xl font-bold">{v}</p><p className="text-xs text-slate-500">{label}</p></div>
                ))}
              </div>
              <p className="mb-3 text-xs text-slate-500">«Participantes» son quienes aceptaron el consentimiento e iniciaron; «pendientes», quienes aún no enviaron. Una misma persona puede iniciar más de una vez.</p>
              <div className="mb-4 flex gap-2">
                <a className="btn-ghost" href={`${base}/results/export?format=xlsx`}><Download className="size-4" /> Excel</a>
                <a className="btn-ghost" href={`${base}/results/export?format=csv`}><Download className="size-4" /> CSV</a>
              </div>
              {!r.completed && <p className="card text-sm text-slate-600">Todavía no hay respuestas completas.</p>}
              {r.completed > 0 && !!r.likert.length && (
                <section className="card mb-4 space-y-3">
                  <h2 className="font-semibold">Distribución Likert</h2>
                  {r.likert.map((q) => (
                    <div key={q.id}>
                      <p className="mb-1 text-sm">{q.number}. {q.text}</p>
                      <div className="flex h-6 overflow-hidden rounded-lg bg-slate-100">
                        {q.options.map((o, i) => o.count > 0 && <div key={o.value} title={`${o.label}: ${o.count} (${o.percent.toFixed(1)}%)`} className="flex items-center justify-center text-[11px] text-white" style={{ width: `${o.percent}%`, background: COLORS[i] }}>{o.percent >= 8 ? `${Math.round(o.percent)}%` : ""}</div>)}
                      </div>
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-3 text-xs">{r.likert[0].options.map((o, i) => <span key={o.value} className="flex items-center gap-1"><span className="size-3 rounded" style={{ background: COLORS[i] }} />{o.value}. {o.label}</span>)}</div>
                </section>
              )}
              {r.completed > 0 && r.questions.map((q) => (
                <section key={q.id} className="card mb-3">
                  <h3 className="mb-2 text-sm font-semibold">{q.number}. {q.text} <span className="font-normal text-slate-500">(n = {q.n})</span></h3>
                  <div className="space-y-1.5">
                    {q.options.map((o) => (
                      <div key={o.value} className="grid grid-cols-[minmax(0,11rem)_1fr_5rem] items-center gap-2 text-xs">
                        <span>{o.emoji} {o.label}</span>
                        <div className="h-4 rounded bg-olive-50"><div className="h-full rounded bg-olive-500 transition-all" style={{ width: `${o.percent}%` }} /></div>
                        <span className="text-right">{o.count} · {o.percent.toFixed(1)}%</span>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </>
          )}
        </>
      )}
    </>
  );
}
