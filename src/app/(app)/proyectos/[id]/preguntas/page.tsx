"use client";

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AlertTriangle, ArrowDown, ArrowUp, Check, Copy, GripVertical, Loader2, Plus, SearchCheck, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useProject } from "@/components/ProjectStore";
import { PageHeader, Toggle } from "@/components/ui";
import { api } from "@/lib/client";
import { newQuestion } from "@/lib/defaults";
import { uid } from "@/lib/ids";
import { coherenceWarning } from "@/lib/scales";
import { listIndicators, traceRows } from "@/lib/trace";
import type { Question } from "@/lib/types";

type Review = { tieneProblemas: boolean; problemas: { tipo: string; explicacion: string }[]; propuesta: string };

export default function Preguntas() {
  const { project, setQuestions } = useProject();
  const [tab, setTab] = useState<"items" | "matriz">("items");
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const move = (from: number, to: number) => setQuestions((qs) => arrayMove(qs, from, to));
  const dragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    move(project.questions.findIndex((q) => q.id === active.id), project.questions.findIndex((q) => q.id === over.id));
  };
  return (
    <>
      <PageHeader title="Preguntas">
        <button className={tab === "items" ? "btn-violet" : "btn-ghost"} onClick={() => setTab("items")}>Mis preguntas</button>
        <button className={tab === "matriz" ? "btn-violet" : "btn-ghost"} onClick={() => setTab("matriz")}>Matriz de coherencia</button>
      </PageHeader>
      {tab === "matriz" ? <><p className="mb-3 text-sm text-slate-600">Comprueba que cada pregunta corresponda a una variable, dimensión e indicador.</p><Matrix /></> : (
        <>
          <Generator />
          {!project.questions.length && <p className="card mb-3 text-center text-sm text-slate-600">Todavía no hay preguntas. Elige un indicador arriba y pulsa <strong>Generar</strong>, o usa <strong>Agregar pregunta</strong> para escribirla tú.</p>}
          <DndContext id="preguntas" sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragEnd}>
            <SortableContext items={project.questions.map((q) => q.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {project.questions.map((q, i) => <Item key={q.id} q={q} index={i} total={project.questions.length} move={move} />)}
              </div>
            </SortableContext>
          </DndContext>
          <button className="btn-primary mt-4" onClick={() => setQuestions((qs) => [...qs, newQuestion(project.scales[0].id)])}><Plus className="size-4" /> Agregar pregunta</button>
        </>
      )}
    </>
  );
}

function IndicatorSelect({ value, onChange, empty }: { value: string; onChange: (v: string) => void; empty: string }) {
  const { project } = useProject();
  return (
    <select className="input" aria-label="Indicador" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{empty}</option>
      {listIndicators(project.core.variables).map((x) => (
        <option key={x.indicator.id} value={x.indicator.id}>{x.variable.name || "Variable"} › {x.dimension.name || "Dimensión"} › {x.indicator.name || "Indicador"}</option>
      ))}
    </select>
  );
}

function Generator() {
  const { project, setQuestions, flush } = useProject();
  const [indicatorId, setIndicator] = useState("");
  const [scaleId, setScale] = useState(project.scales[0].id);
  const [count, setCount] = useState(3);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const generate = async () => {
    setBusy(true);
    setError("");
    try {
      if (!(await flush())) throw new Error("Primero hay que guardar el proyecto.");
      const { items } = await api<{ items: { texto: string; justificacion: string; escalaSugerida: string }[] }>(`/api/projects/${project.id}/generate`, { method: "POST", body: { indicatorId, scaleId, count } });
      setQuestions((qs) => [...qs, ...items.map((it) => ({
        ...newQuestion(scaleId, indicatorId), text: it.texto, aiGenerated: true, reviewed: false,
        justification: `${it.justificacion}${it.escalaSugerida ? ` (Escala sugerida: ${it.escalaSugerida})` : ""}`.slice(0, 1500),
      }))]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="card mb-4 space-y-3 border-violet-200">
      <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-violet-600" /> Pedir preguntas a la IA</h2>
      <p className="text-sm text-slate-600">Elige el indicador, el tipo de respuesta y cuántas preguntas quieres (máximo 8).</p>
      <div className="grid gap-2 md:grid-cols-[2fr_1fr_90px_auto]">
        <IndicatorSelect value={indicatorId} onChange={setIndicator} empty="Elige un indicador" />
        <select className="input" aria-label="Escala" value={scaleId} onChange={(e) => setScale(e.target.value)}>
          {project.scales.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input className="input" type="number" aria-label="Cantidad de ítems" min={1} max={8} value={count} onChange={(e) => setCount(Math.max(1, Math.min(8, Number(e.target.value) || 1)))} />
        <button className="btn-violet" disabled={!indicatorId || busy} onClick={generate}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Generar</button>
      </div>
      {!listIndicators(project.core.variables).length && <p className="alert-warn">Para usar la IA necesitas al menos un indicador. <Link className="font-semibold underline" href={`/proyectos/${project.id}/variables`}>Ir a Variables</Link></p>}
      <p className="text-xs text-slate-500">Se envían al servicio de IA (OpenAI, mediante n8n) solo la variable, definiciones, dimensión, indicador, población, objetivo, escala e ítems existentes. Los ítems generados quedan pendientes de revisión y validación.</p>
      {error && <p className="alert-error" role="alert">{error}</p>}
    </section>
  );
}

function Item({ q, index, total, move }: { q: Question; index: number; total: number; move: (a: number, b: number) => void }) {
  const { project, setQuestions, flush } = useProject();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: q.id });
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState("");
  const patch = (p: Partial<Question>) => setQuestions((qs) => qs.map((x) => (x.id === q.id ? { ...x, ...p } : x)));
  const warning = q.text.trim() ? coherenceWarning(q.text, project.scales.find((s) => s.id === q.scaleId)) : null;
  const check = async () => {
    setBusy(true); setError(""); setReview(null);
    try {
      if (!(await flush())) throw new Error("Primero hay que guardar el proyecto.");
      setReview(await api<Review>(`/api/projects/${project.id}/review-item`, { method: "POST", body: { text: q.text, indicatorId: q.indicatorId } }));
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <article ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`card space-y-3 ${isDragging ? "relative z-10 shadow-lg" : ""}`}>
      <div className="flex flex-wrap items-center gap-1">
        <button className="icon-btn cursor-grab touch-none" aria-label="Arrastrar para reordenar" {...attributes} {...listeners}><GripVertical className="size-4" /></button>
        <strong className="mr-auto text-sm">Ítem {index + 1}</strong>
        {q.aiGenerated && !q.reviewed && <span className="badge bg-amber-100 text-amber-800">Generado por IA, pendiente de revisión y validación</span>}
        {q.aiGenerated && q.reviewed && <span className="badge bg-green-100 text-green-800">Generado por IA, revisado (falta validación)</span>}
        <button className="icon-btn" aria-label="Subir" disabled={index === 0} onClick={() => move(index, index - 1)}><ArrowUp className="size-4" /></button>
        <button className="icon-btn" aria-label="Bajar" disabled={index === total - 1} onClick={() => move(index, index + 1)}><ArrowDown className="size-4" /></button>
        <button className="icon-btn" aria-label="Duplicar" title="Duplicar" onClick={() => setQuestions((qs) => qs.toSpliced(index + 1, 0, { ...q, id: uid("q") }))}><Copy className="size-4" /></button>
        <button className="icon-btn" aria-label="Eliminar" title="Eliminar" onClick={() => { if (confirm("¿Eliminar esta pregunta?")) setQuestions((qs) => qs.filter((x) => x.id !== q.id)); }}><Trash2 className="size-4" /></button>
      </div>
      <textarea className="input" rows={2} maxLength={1000} aria-label={`Texto del ítem ${index + 1}`} placeholder="Escribe el enunciado" value={q.text} onChange={(e) => patch({ text: e.target.value })} />
      <div className="grid gap-2 md:grid-cols-2">
        <IndicatorSelect value={q.indicatorId} onChange={(v) => patch({ indicatorId: v })} empty="Sin indicador" />
        <select className="input" aria-label="Escala" value={q.scaleId} onChange={(e) => patch({ scaleId: e.target.value })}>
          {project.scales.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Toggle label="Obligatoria" checked={q.required} onChange={(v) => patch({ required: v })} />
        {q.aiGenerated && !q.reviewed && <button className="btn-ghost" onClick={() => patch({ reviewed: true })}><Check className="size-4" /> Marcar como revisado</button>}
        <button className="btn-ghost" disabled={busy || q.text.trim().length < 5} onClick={check}>{busy ? <Loader2 className="size-4 animate-spin" /> : <SearchCheck className="size-4" />} Revisar con IA</button>
      </div>
      {q.justification && <p className="text-xs text-slate-500"><strong>Justificación de la IA:</strong> {q.justification}</p>}
      {warning && <p className="alert-warn flex items-center gap-2"><AlertTriangle className="size-4 shrink-0" /> {warning}</p>}
      {error && <p className="alert-error">{error}</p>}
      {review && (
        <div className="alert-info space-y-2">
          {review.tieneProblemas ? (
            <>
              <ul className="list-disc pl-5">{review.problemas.map((p, i) => <li key={i}><strong className="capitalize">{p.tipo}:</strong> {p.explicacion}</li>)}</ul>
              <p><strong>Propuesta:</strong> {review.propuesta}</p>
              <button className="btn-violet" disabled={!review.propuesta} onClick={() => { patch({ text: review.propuesta, aiGenerated: true, reviewed: false }); setReview(null); }}>Usar propuesta</button>
            </>
          ) : <p>La IA no detectó preguntas dobles, ambiguas ni inductivas. Esto no sustituye la validación.</p>}
          <button className="btn-ghost ml-2" onClick={() => setReview(null)}>Cerrar</button>
        </div>
      )}
    </article>
  );
}

function Matrix() {
  const { project } = useProject();
  const rows = traceRows(project.core.variables, project.questions, project.scales);
  const missing = listIndicators(project.core.variables).filter((x) => !project.questions.some((q) => q.indicatorId === x.indicator.id));
  return (
    <>
      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-olive-100"><tr>{["Variable", "Dimensión", "Indicador", "Ítem", "Escala"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.question.id} className="border-t border-black/5 align-top">
                <td className="p-3">{r.variable || "—"}</td><td className="p-3">{r.dimension || "—"}</td><td className="p-3">{r.indicator || "—"}</td>
                <td className="p-3">{r.number}. {r.question.text}</td><td className="p-3">{r.scale}</td>
              </tr>
            ))}
            {!rows.length && <tr><td className="p-3 text-slate-500" colSpan={5}>Sin preguntas.</td></tr>}
          </tbody>
        </table>
      </div>
      {!!missing.length && <p className="alert-warn mt-3">Indicadores sin ítems: {missing.map((m) => m.indicator.name || "(sin nombre)").join(", ")}.</p>}
    </>
  );
}
