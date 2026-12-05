"use client";

/* eslint-disable @next/next/no-img-element */
import { AlertTriangle, Check, Copy, ImagePlus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useProject } from "@/components/ProjectStore";
import { OptionPicker } from "@/components/Survey";
import { Field, PageHeader } from "@/components/ui";
import { uid } from "@/lib/ids";
import { FACE_IMAGES, FACE_SCALE_NAME, makeFaceScale } from "@/lib/faces";
import { compressImage } from "@/lib/image";
import { KIND_LABELS, coherenceWarning, makeScale } from "@/lib/scales";
import { MAX_SCALES_CHARS, SCALE_KINDS, type Scale, type ScaleKind } from "@/lib/types";

const KIND_HELP: Record<ScaleKind, string> = {
  likert: "Cuánto está de acuerdo con una afirmación.",
  caritas: "Gestos para calificar de un vistazo.",
  imagen: "Tus propias imágenes como opciones.",
  frecuencia: "Cada cuánto ocurre algo.",
  importancia: "Qué tan importante es algo.",
  satisfaccion: "Qué tan satisfecha está la persona.",
  intensidad: "En qué medida ocurre algo.",
  personalizada: "Escribes tú cada opción.",
};

export default function Escalas() {
  const { project, setScales, setQuestions } = useProject();
  const [selected, setSelected] = useState(project.questions[0]?.scaleId ?? project.scales[0].id);
  const [points, setPoints] = useState(5);
  const scale = project.scales.find((s) => s.id === selected) ?? project.scales[0];
  const uses = (id: string) => project.questions.filter((q) => q.scaleId === id).length;
  const used = JSON.stringify(project.scales).length;
  const warnings = project.questions
    .map((q, i) => ({ i, w: q.text.trim() ? coherenceWarning(q.text, project.scales.find((s) => s.id === q.scaleId)) : null }))
    .filter((x) => x.w);
  const create = (kind: ScaleKind) => {
    const s = makeScale(kind, points);
    setScales((all) => [...all, s]);
    setSelected(s.id);
    document.getElementById("editor-escala")?.scrollIntoView({ behavior: "smooth" });
  };
  const faces = project.scales.find((s) => s.name === FACE_SCALE_NAME);
  const addFaces = () => {
    const s = faces ?? makeFaceScale();
    if (!faces) {
      if (JSON.stringify([...project.scales, s]).length > MAX_SCALES_CHARS) return alert("No hay espacio para más imágenes en este proyecto.");
      setScales((all) => [...all, s]);
    }
    setSelected(s.id);
    document.getElementById("editor-escala")?.scrollIntoView({ behavior: "smooth" });
  };
  const applyAll = () => {
    if (confirm(`¿Usar «${scale.name}» en las ${project.questions.length} preguntas?`)) setQuestions((qs) => qs.map((q) => ({ ...q, scaleId: scale.id })));
  };
  return (
    <>
      <PageHeader title="Escalas de respuesta" />
      <h2 className="mb-2 font-semibold">1. Elige una escala para ver y editar</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {project.scales.map((s) => (
          <button key={s.id} aria-pressed={s.id === scale.id} onClick={() => setSelected(s.id)}
            className={`cursor-pointer rounded-2xl border-2 p-3 text-left transition ${s.id === scale.id ? "border-violet-600 bg-violet-50" : "border-slate-200 hover:border-olive-500"}`}>
            <span className="block text-sm font-semibold">{s.name || "Sin nombre"}</span>
            <span className="mt-2 flex gap-1" aria-hidden>
              {s.options.map((o) => <span key={o.id} className="flex h-7 flex-1 items-center justify-center overflow-hidden rounded-md bg-olive-100 text-xs font-semibold">{o.image ? <img src={o.image} alt="" className="h-full object-contain" /> : o.emoji || o.value}</span>)}
            </span>
            <span className="mt-1 flex justify-between gap-2 text-[11px] text-slate-600" aria-hidden><span>{s.options[0]?.label}</span><span className="text-right">{s.options.at(-1)?.label}</span></span>
            <span className="mt-2 block text-xs text-slate-600">{uses(s.id) ? `La usan ${uses(s.id)} pregunta(s)` : "Sin usar"}</span>
          </button>
        ))}
      </div>

      <div id="editor-escala" className="scroll-mt-4">
        <div className="mb-2 mt-8 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">2. Ajusta las opciones</h2>
          {!!project.questions.length && <button className="btn-violet" disabled={uses(scale.id) === project.questions.length} onClick={applyAll}><Check className="size-4" /> {uses(scale.id) === project.questions.length ? "En todas las preguntas" : "Usar en todas las preguntas"}</button>}
        </div>
        <ScaleCard key={scale.id} scale={scale} />
      </div>
      {!!warnings.length && (
        <div className="alert-warn mt-4 space-y-1">
          <p className="font-semibold">Revisa estas preguntas:</p>
          {warnings.map((w) => <p key={w.i} className="flex items-start gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0" /> Ítem {w.i + 1}: {w.w}</p>)}
          <Link className="font-semibold underline" href={`/proyectos/${project.id}/preguntas`}>Cambiar la escala de una pregunta</Link>
        </div>
      )}

      <div className="mb-2 mt-8 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">3. ¿Necesitas otra? Créala</h2>
        <div className="flex items-center gap-1 text-sm" role="group" aria-label="Puntos para escalas personalizadas o de imágenes">
          <span className="mr-1 text-slate-600">Puntos (personalizada e imágenes):</span>
          {[3, 4, 5, 7].map((n) => <button key={n} aria-pressed={points === n} className={points === n ? "btn-violet px-3" : "btn-ghost px-3"} onClick={() => setPoints(n)}>{n}</button>)}
        </div>
      </div>
      <button onClick={addFaces} className="mb-3 flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-olive-200 bg-olive-50 p-3 text-left transition hover:border-olive-600">
        <span>
          <span className="flex items-center gap-1 text-sm font-semibold">{faces ? <Check className="size-4" /> : <Plus className="size-4" />} {FACE_SCALE_NAME}</span>
          <span className="block text-xs text-slate-600">{faces ? "Ya está en tu proyecto. Pulsa para verla." : "Lista para usar: 5 caritas de color con sus etiquetas."}</span>
        </span>
        <span className="flex gap-1.5" aria-hidden>{FACE_IMAGES.map((src) => <img key={src} src={src} alt="" className="size-9" />)}</span>
      </button>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {SCALE_KINDS.map((k) => (
          <button key={k} onClick={() => create(k)} className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 p-3 text-left transition hover:border-olive-600 hover:bg-olive-50">
            <span className="flex items-center gap-1 text-sm font-semibold"><Plus className="size-4" /> {KIND_LABELS[k]}</span>
            <span className="mt-1 block text-xs text-slate-600">{KIND_HELP[k]}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-600">Espacio usado por escalas e imágenes: {Math.round(used / 1024)} KB de {Math.round(MAX_SCALES_CHARS / 1024)} KB.</p>
      {used > MAX_SCALES_CHARS * 0.75 && <p className="alert-warn mt-2">Te acercas al límite de almacenamiento de imágenes.</p>}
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
    <section className="card animate-fade space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <Field className="min-w-52 flex-1" label="Nombre" maxLength={200} value={scale.name} onChange={(name) => patch({ name })} />
        <span className="badge mb-2 bg-violet-100 text-violet-800">{KIND_LABELS[scale.kind]}</span>
        <span className="mb-2 text-xs text-slate-500">{uses} pregunta(s)</span>
        <button className="icon-btn" aria-label="Duplicar escala" title="Duplicar" onClick={() => setScales((all) => { const id = uid("s"); return [...all, { ...scale, id, name: `${scale.name} (copia)`, options: scale.options.map((o) => ({ ...o, id: uid("o") })) }]; })}><Copy className="size-4" /></button>
        <button className="icon-btn" aria-label="Eliminar escala" title={uses ? "En uso: cambia primero la escala de esas preguntas" : "Eliminar"} disabled={uses > 0 || project.scales.length === 1} onClick={() => { if (confirm("¿Eliminar la escala?")) setScales((all) => all.filter((s) => s.id !== scale.id)); }}><Trash2 className="size-4" /></button>
      </div>
      <div className="rounded-xl bg-slate-50 p-3">
        <p className="label">Así la verá quien responda (pruébala)</p>
        <OptionPicker scale={scale} name={`demo-${scale.id}`} value={preview} onChange={setPreview} layout="clasico" />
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
    </section>
  );
}
