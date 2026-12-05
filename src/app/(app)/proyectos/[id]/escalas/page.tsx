"use client";

/* eslint-disable @next/next/no-img-element */
import { AlertTriangle, Copy, ImagePlus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useProject } from "@/components/ProjectStore";
import { OptionPicker } from "@/components/Survey";
import { Field, PageHeader } from "@/components/ui";
import { uid } from "@/lib/ids";
import { compressImage } from "@/lib/image";
import { KIND_LABELS, coherenceWarning, makeScale } from "@/lib/scales";
import { MAX_SCALES_CHARS, SCALE_KINDS, type Scale, type ScaleKind } from "@/lib/types";

export default function Escalas() {
  const { project, setScales, setQuestions } = useProject();
  const [kind, setKind] = useState<ScaleKind>("personalizada");
  const [points, setPoints] = useState(5);
  const used = JSON.stringify(project.scales).length;
  const flexible = kind === "imagen" || kind === "personalizada";
  const warnings = project.questions
    .map((q, i) => ({ i, w: q.text.trim() ? coherenceWarning(q.text, project.scales.find((s) => s.id === q.scaleId)) : null }))
    .filter((x) => x.w);
  return (
    <>
      <PageHeader title="Escalas" description="Edita las etiquetas o crea escalas nuevas. Cambiar de escala nunca borra preguntas." />
      <section className="card mb-4 flex flex-wrap items-end gap-3">
        <label><span className="label">Tipo</span>
          <select className="input" value={kind} onChange={(e) => setKind(e.target.value as ScaleKind)}>{SCALE_KINDS.map((k) => <option key={k} value={k}>{KIND_LABELS[k]}</option>)}</select>
        </label>
        {flexible && (
          <label><span className="label">Puntos</span>
            <select className="input" value={points} onChange={(e) => setPoints(Number(e.target.value))}>{[3, 4, 5, 7].map((n) => <option key={n}>{n}</option>)}</select>
          </label>
        )}
        <button className="btn-primary" onClick={() => setScales((s) => [...s, makeScale(kind, points)])}><Plus className="size-4" /> Crear escala</button>
        <p className="ml-auto text-xs text-slate-500">Almacenamiento de escalas e imágenes: {Math.round(used / 1024)} KB de {Math.round(MAX_SCALES_CHARS / 1024)} KB</p>
      </section>
      {used > MAX_SCALES_CHARS * 0.75 && <p className="alert-warn mb-4">Te acercas al límite de almacenamiento de imágenes. n8n Data Tables dispone de 50 MB en total.</p>}
      <section className="card mb-4 space-y-2">
        <h2 className="font-semibold">Asignar una escala a todas las preguntas</h2>
        <select className="input max-w-sm" aria-label="Aplicar escala a todas" value="" onChange={(e) => { const id = e.target.value; if (id && confirm("¿Cambiar la escala de todas las preguntas?")) setQuestions((qs) => qs.map((q) => ({ ...q, scaleId: id }))); }}>
          <option value="">Elegir escala…</option>
          {project.scales.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        {warnings.map((w) => <p key={w.i} className="alert-warn flex items-center gap-2"><AlertTriangle className="size-4 shrink-0" /> Ítem {w.i + 1}: {w.w}</p>)}
      </section>
      <div className="space-y-4">{project.scales.map((s) => <ScaleCard key={s.id} scale={s} />)}</div>
    </>
  );
}

function ScaleCard({ scale }: { scale: Scale }) {
  const { project, setScales } = useProject();
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<number>();
  const uses = project.questions.filter((q) => q.scaleId === scale.id).length;
  const patch = (p: Partial<Scale>) => setScales((all) => all.map((s) => (s.id === scale.id ? { ...s, ...p } : s)));
  const setOption = (id: string, p: Partial<Scale["options"][number]>) =>
    setScales((all) => all.map((s) => (s.id === scale.id ? { ...s, options: s.options.map((o) => (o.id === id ? { ...o, ...p } : o)) } : s)));
  const upload = async (id: string, file?: File) => {
    if (!file) return;
    setError("");
    try {
      const image = await compressImage(file);
      const next = project.scales.map((s) => (s.id === scale.id ? { ...s, options: s.options.map((o) => (o.id === id ? { ...o, image } : o)) } : s));
      if (JSON.stringify(next).length > MAX_SCALES_CHARS) throw new Error("No hay espacio para más imágenes en este proyecto.");
      setOption(id, { image });
    } catch (e) { setError((e as Error).message); }
  };
  const renumber = (options: Scale["options"]) => options.map((o, i) => ({ ...o, value: i + 1 }));
  const resizable = scale.kind === "imagen" || scale.kind === "personalizada";
  return (
    <section className="card animate-fade space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <Field className="min-w-52 flex-1" label="Nombre" maxLength={200} value={scale.name} onChange={(name) => patch({ name })} />
        <span className="badge mb-2 bg-violet-100 text-violet-800">{KIND_LABELS[scale.kind]}</span>
        <span className="mb-2 text-xs text-slate-500">{uses} pregunta(s)</span>
        <button className="icon-btn" aria-label="Duplicar escala" title="Duplicar" onClick={() => setScales((all) => { const id = uid("s"); return [...all, { ...scale, id, name: `${scale.name} (copia)`, options: scale.options.map((o) => ({ ...o, id: uid("o") })) }]; })}><Copy className="size-4" /></button>
        <button className="icon-btn" aria-label="Eliminar escala" title={uses ? "En uso: cambia primero la escala de esas preguntas" : "Eliminar"} disabled={uses > 0 || project.scales.length === 1} onClick={() => { if (confirm("¿Eliminar la escala?")) setScales((all) => all.filter((s) => s.id !== scale.id)); }}><Trash2 className="size-4" /></button>
      </div>
      <div className="space-y-2">
        {scale.options.map((o) => (
          <div key={o.id} className="flex flex-wrap items-center gap-2">
            <span className="w-6 text-center text-sm font-semibold">{o.value}</span>
            {scale.kind === "caritas" && <input className="input w-16 text-center text-xl" aria-label="Emoji" maxLength={8} value={o.emoji ?? ""} onChange={(e) => setOption(o.id, { emoji: e.target.value })} />}
            {scale.kind === "imagen" && (
              <>
                {o.image ? <img src={o.image} alt={o.label} className="size-12 rounded-lg border object-contain" /> : <span className="flex size-12 items-center justify-center rounded-lg border border-dashed text-slate-400"><ImagePlus className="size-4" /></span>}
                <label className="btn-ghost">{o.image ? "Reemplazar" : "Subir imagen"}
                  <input type="file" className="sr-only" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={(e) => { void upload(o.id, e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                {o.image && <button className="btn-ghost" onClick={() => setOption(o.id, { image: undefined })}>Quitar</button>}
              </>
            )}
            <input className="input min-w-40 flex-1" aria-label={`Etiqueta ${o.value}`} maxLength={200} value={o.label} onChange={(e) => setOption(o.id, { label: e.target.value })} />
            {resizable && <button className="icon-btn" aria-label="Quitar opción" disabled={scale.options.length <= 2} onClick={() => patch({ options: renumber(scale.options.filter((x) => x.id !== o.id)) })}><Trash2 className="size-4" /></button>}
          </div>
        ))}
      </div>
      {resizable && <button className="btn-ghost" disabled={scale.options.length >= 7} onClick={() => patch({ options: renumber([...scale.options, { id: uid("o"), value: 0, label: "Nueva opción" }]) })}><Plus className="size-4" /> Opción</button>}
      {scale.kind === "imagen" && (
        <label className="block text-sm">Tamaño de imagen: {scale.imageSize} px
          <input type="range" className="ml-3 w-48 accent-olive-600 align-middle" min={40} max={160} value={scale.imageSize} onChange={(e) => patch({ imageSize: Number(e.target.value) })} />
        </label>
      )}
      {error && <p className="alert-error">{error}</p>}
      <div className="rounded-xl bg-slate-50 p-3">
        <p className="label">Vista previa (haz clic para probar)</p>
        <OptionPicker scale={scale} name={`demo-${scale.id}`} value={preview} onChange={setPreview} layout="clasico" />
      </div>
    </section>
  );
}
