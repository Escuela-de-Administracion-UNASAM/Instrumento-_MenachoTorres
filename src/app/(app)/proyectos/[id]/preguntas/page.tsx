"use client";

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AlertTriangle, ArrowDown, ArrowUp, Check, ChevronDown, Copy, GripVertical, Loader2, Plus, SearchCheck, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { useProject } from "@/components/ProjectStore";
import { Toast, ToastLink } from "@/components/Toast";
import { PageHeader, Tabs, Toggle } from "@/components/ui";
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
  const [openId, setOpenId] = useState("");
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const move = (from: number, to: number) => setQuestions((qs) => arrayMove(qs, from, to));
  const dragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    move(project.questions.findIndex((q) => q.id === active.id), project.questions.findIndex((q) => q.id === over.id));
  };
  return (
    <>
      <PageHeader title="Preguntas" />
      <Tabs label="Vistas de preguntas" value={tab} onChange={(id) => setTab(id as "items" | "matriz")}
        tabs={[{ id: "items", label: "Mis preguntas", hint: `${project.questions.length} en total` }, { id: "matriz", label: "Matriz de coherencia", hint: "Qué mide cada una" }]} />
      {tab === "matriz" ? <Matrix /> : (
        <>
          <Generator />
          <DndContext id="preguntas" sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragEnd}>
            <SortableContext items={project.questions.map((q) => q.id)} strategy={verticalListSortingStrategy}>
              {!!project.questions.length && (
                <ol aria-label="Preguntas del cuestionario" className="border-y border-slate-300">
                  {project.questions.map((q, i) => <Item key={q.id} q={q} index={i} total={project.questions.length} move={move} open={openId === q.id} toggle={() => setOpenId(openId === q.id ? "" : q.id)} />)}
                </ol>
              )}
            </SortableContext>
          </DndContext>
          <button data-pendiente={project.questions.length ? undefined : "dato"} className="btn-primary mt-4" onClick={() => { const q = newQuestion(project.scales[0].id); setQuestions((qs) => [...qs, q]); setOpenId(q.id); }}><Plus className="size-4" /> Agregar pregunta</button>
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
    <section className="mb-6 space-y-3 rounded-2xl bg-slate-100 p-5">
      <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-olive-600" /> Pedir preguntas a la IA</h2>
      <div className="grid gap-2 md:grid-cols-[2fr_1fr_90px_auto]">
        <IndicatorSelect value={indicatorId} onChange={setIndicator} empty="Elige un indicador" />
        <select className="input" aria-label="Escala" value={scaleId} onChange={(e) => setScale(e.target.value)}>
          {project.scales.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input className="input" type="number" aria-label="Cantidad de ítems" min={1} max={8} value={count} onChange={(e) => setCount(Math.max(1, Math.min(8, Number(e.target.value) || 1)))} />
        <button className="btn-violet" disabled={!indicatorId || busy} onClick={generate}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Generar</button>
      </div>
      {!listIndicators(project.core.variables).length && <Toast title="Para usar la IA necesitas al menos un indicador"><ToastLink href={`/proyectos/${project.id}/variables`}>Ir a Variables</ToastLink></Toast>}
      <p className="text-xs text-slate-600">Se envían a la IA (OpenAI, mediante n8n) solo la variable, definiciones, dimensión, indicador, población, objetivo, escala y preguntas existentes. Lo generado queda pendiente de tu revisión y validación.</p>
      {error && <p className="alert-error" role="alert">{error}</p>}
    </section>
  );
}

function Item({ q, index, total, move, open, toggle }: { q: Question; index: number; total: number; move: (a: number, b: number) => void; open: boolean; toggle: () => void }) {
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
  const indicator = listIndicators(project.core.variables).find((x) => x.indicator.id === q.indicatorId);
  const scale = project.scales.find((s) => s.id === q.scaleId);
  const state = !q.text.trim() ? "Sin texto" : !q.reviewed ? "IA · por revisar" : "";
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`border-t border-slate-200 first:border-t-0 ${open ? "bg-slate-50" : "bg-white"} ${isDragging ? "relative z-10 shadow-lg" : ""}`}>
      <div className="flex items-start gap-1 py-4 pr-2 sm:gap-3">
        <button className="icon-btn mt-0.5 cursor-grab touch-none px-1" aria-label={`Arrastrar el ítem ${index + 1} para reordenar`} {...attributes} {...listeners}><GripVertical className="size-4" /></button>
        <span aria-hidden className={`w-10 shrink-0 text-right text-2xl font-light tabular-nums leading-8 ${open ? "text-olive-700" : "text-slate-400"}`}>{String(index + 1).padStart(2, "0")}</span>
        <button type="button" aria-expanded={open} onClick={toggle} data-pendiente={!open && state ? "seccion" : undefined} className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-lg pl-2 text-left focus-visible:outline-2 focus-visible:outline-violet-500">
          <span className="min-w-0 flex-1">
            <span className="sr-only">Ítem {index + 1}: </span>
            <span className={`block break-words pt-1 font-medium leading-6 ${q.text.trim() ? "text-slate-900" : "italic text-slate-400"}`}>{q.text.trim() || "Escribe el enunciado"}</span>
            <span className="flex flex-wrap items-center gap-x-4 text-xs text-slate-500">
              <span>{indicator ? `${indicator.variable.name || "Variable"} › ${indicator.dimension.name || "Dimensión"} › ${indicator.indicator.name || "Indicador"}` : "Sin indicador"}</span>
              <span>{scale?.name}</span>
              {!q.required && <span>Opcional</span>}
              {state && <span className="flex items-center gap-1.5 font-semibold text-amber-800"><span aria-hidden className="size-1.5 rounded-full bg-amber-500" />{state}</span>}
            </span>
          </span>
          <ChevronDown aria-hidden className={`mt-2 size-4 shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      {open && (
        <div className="animate-fade space-y-5 pb-5 pr-4 pl-4 sm:pl-[6.25rem]">
          <label className="block">
            <span className="label">Enunciado del ítem {index + 1}</span>
            <textarea className="input text-base" rows={2} maxLength={1000} aria-label={`Texto del ítem ${index + 1}`} placeholder="Escribe el enunciado" autoFocus={!q.text} value={q.text} onChange={(e) => patch({ text: e.target.value })} />
          </label>
          {warning && <p className="flex items-start gap-2 text-sm text-amber-800"><AlertTriangle className="mt-0.5 size-4 shrink-0" /> {warning}</p>}
          <div className="grid gap-4 md:grid-cols-2">
            <div><span className="label">Mide el indicador</span><IndicatorSelect value={q.indicatorId} onChange={(v) => patch({ indicatorId: v })} empty="Sin indicador" /></div>
            <label><span className="label">Se responde con</span>
              <select className="input" aria-label="Escala" value={q.scaleId} onChange={(e) => patch({ scaleId: e.target.value })}>
                {project.scales.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          </div>
          {scale && (
            <ol aria-label="Opciones de respuesta" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700">
              {scale.options.map((o) => <li key={o.id} className="flex items-center gap-1.5"><span aria-hidden className="flex size-5 items-center justify-center rounded-full border border-slate-400 text-[11px]">{o.emoji || o.value}</span>{o.label}</li>)}
            </ol>
          )}
          {q.justification && <details className="text-xs text-slate-600"><summary className="w-fit cursor-pointer">Por qué la propuso la IA</summary><p className="mt-1">{q.justification}</p></details>}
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
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
            <div className="mr-auto flex flex-wrap items-center gap-3">
              <Toggle label="Obligatoria" checked={q.required} onChange={(v) => patch({ required: v })} />
              {q.aiGenerated && !q.reviewed && <button data-pendiente="dato" className="btn-primary" onClick={() => patch({ reviewed: true })}><Check className="size-4" /> Marcar como revisado</button>}
              <button className="btn-text" disabled={busy || q.text.trim().length < 5} onClick={check}>{busy ? <Loader2 className="size-4 animate-spin" /> : <SearchCheck className="size-4" />} Revisar con IA</button>
            </div>
            <button className="icon-btn" aria-label="Subir" title="Subir" disabled={index === 0} onClick={() => move(index, index - 1)}><ArrowUp className="size-4" /></button>
            <button className="icon-btn" aria-label="Bajar" title="Bajar" disabled={index === total - 1} onClick={() => move(index, index + 1)}><ArrowDown className="size-4" /></button>
            <button className="icon-btn" aria-label="Duplicar" title="Duplicar" onClick={() => setQuestions((qs) => qs.toSpliced(index + 1, 0, { ...q, id: uid("q") }))}><Copy className="size-4" /></button>
            <button className="icon-btn hover:bg-red-50 hover:text-red-700" aria-label="Eliminar" title="Eliminar" onClick={() => { if (confirm("¿Eliminar esta pregunta?")) setQuestions((qs) => qs.filter((x) => x.id !== q.id)); }}><Trash2 className="size-4" /></button>
          </div>
        </div>
      )}
    </li>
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
      {!!missing.length && <Toast title="Indicadores sin ítems">{missing.map((m) => m.indicator.name || "(sin nombre)").join(", ")}.</Toast>}
    </>
  );
}
