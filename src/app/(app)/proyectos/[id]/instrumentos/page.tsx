"use client";

import { Download, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useProject } from "@/components/ProjectStore";
import { Field, PageHeader, TextList } from "@/components/ui";
import { download } from "@/lib/download";
import { uid } from "@/lib/ids";
import { SPECS, newInstrument } from "@/lib/instruments";
import { INSTRUMENT_TYPES, type Instrument, type InstrumentType } from "@/lib/types";

export default function Instrumentos() {
  const { project, setCore, flush } = useProject();
  const [type, setType] = useState<InstrumentType>("entrevista");
  const [selected, setSelected] = useState(project.core.instruments[0]?.id ?? "");
  const [error, setError] = useState("");
  const current = project.core.instruments.find((i) => i.id === selected);
  return (
    <>
      <PageHeader title="Otros instrumentos" description="Cada tipo tiene su propia estructura.">
        <select className="input w-auto" aria-label="Tipo de instrumento" value={type} onChange={(e) => setType(e.target.value as InstrumentType)}>
          {INSTRUMENT_TYPES.map((t) => <option key={t} value={t}>{SPECS[t].name}</option>)}
        </select>
        <button className="btn-primary" onClick={() => { const n = newInstrument(type); setCore((d) => { d.instruments.push(n); }); setSelected(n.id); }}><Plus className="size-4" /> Crear</button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        {project.core.instruments.map((i) => <button key={i.id} className={i.id === selected ? "btn-violet" : "btn-ghost"} onClick={() => setSelected(i.id)}>{i.title || SPECS[i.type].name}</button>)}
      </div>
      {!current ? <p className="card text-sm text-slate-600">Crea o elige un instrumento.</p> : (
        <>
          <div className="mb-3 flex flex-wrap gap-2">
            {(["pdf", "docx"] as const).map((f) => <button key={f} className="btn-ghost" onClick={async () => { setError(""); if (await flush()) await download(`/api/projects/${project.id}/export?format=${f}&doc=instrument&ref=${current.id}`).catch((e) => setError(e.message)); }}><Download className="size-4" /> {f === "pdf" ? "PDF" : "Word"}</button>)}
            <button className="btn-danger" onClick={() => { if (confirm("¿Eliminar este instrumento?")) setCore((d) => { d.instruments = d.instruments.filter((i) => i.id !== current.id); }); }}><Trash2 className="size-4" /> Eliminar</button>
          </div>
          {error && <p className="alert-error mb-3">{error}</p>}
          <Editor key={current.id} ins={current} />
        </>
      )}
    </>
  );
}

function Editor({ ins }: { ins: Instrument }) {
  const { setCore } = useProject();
  const spec = SPECS[ins.type];
  const edit = (fn: (x: Instrument) => void) => setCore((d) => fn(d.instruments.find((i) => i.id === ins.id)!));
  return (
    <div className="space-y-4">
      <section className="card grid gap-3 md:grid-cols-2">
        <Field className="md:col-span-2" label="Título" value={ins.title} onChange={(v) => edit((x) => { x.title = v; })} />
        <h2 className="font-semibold md:col-span-2">Datos generales</h2>
        {ins.fields.map((f, i) => (
          <div key={f.id} className="flex items-center gap-2">
            <input className="input w-2/5 font-medium" aria-label="Nombre del dato" maxLength={200} value={f.label} onChange={(e) => edit((x) => { x.fields[i].label = e.target.value; })} />
            <input className="input" aria-label={f.label} placeholder="(en blanco para llenar)" maxLength={1000} value={f.value} onChange={(e) => edit((x) => { x.fields[i].value = e.target.value; })} />
            <button className="icon-btn" aria-label="Quitar dato" onClick={() => edit((x) => { x.fields.splice(i, 1); })}><Trash2 className="size-4" /></button>
          </div>
        ))}
        <button className="btn-ghost justify-self-start md:col-span-2" onClick={() => edit((x) => { x.fields.push({ id: uid("f"), label: "Nuevo dato", value: "" }); })}><Plus className="size-4" /> Dato</button>
        <Field label="Objetivo" area value={ins.objective} onChange={(v) => edit((x) => { x.objective = v; })} />
        <Field label="Instrucciones" area value={ins.instructions} onChange={(v) => edit((x) => { x.instructions = v; })} />
      </section>
      {spec.interview && (
        <section className="card space-y-4">
          <TextList label="Preguntas principales" items={ins.mainQuestions} onChange={(v) => edit((x) => { x.mainQuestions = v; })} />
          <TextList label="Preguntas de profundización" items={ins.probingQuestions} onChange={(v) => edit((x) => { x.probingQuestions = v; })} />
        </section>
      )}
      {!!spec.columns.length && (
        <section className="card space-y-3">
          {(ins.type === "observacion" || ins.type === "cotejo" || ins.type === "valoracion") && (
            <Field label="Niveles de la escala (separados por |)" value={ins.levels.join("|")} onChange={(v) => edit((x) => { x.levels = v.split("|").slice(0, 10).map((s) => s.slice(0, 100)); })} />
          )}
          {ins.rows.map((row, i) => (
            <div key={row.id} className="rounded-xl border border-olive-200 bg-olive-50 p-3">
              <div className="mb-2 flex justify-between"><strong className="text-sm">Fila {i + 1}</strong><button className="icon-btn" aria-label="Eliminar fila" onClick={() => edit((x) => { x.rows.splice(i, 1); })}><Trash2 className="size-4" /></button></div>
              <div className="grid gap-2 md:grid-cols-2">
                {spec.columns.map(([key, label]) => <Field key={key} label={label} maxLength={1000} value={row.cells[key] ?? ""} onChange={(v) => edit((x) => { x.rows[i].cells[key] = v; })} />)}
              </div>
            </div>
          ))}
          <button className="btn-ghost" onClick={() => edit((x) => { x.rows.push({ id: uid("w"), cells: {} }); })}><Plus className="size-4" /> Fila</button>
        </section>
      )}
      {spec.test && (
        <section className="card space-y-3">
          <p className="text-sm text-slate-600">Puntaje total: <strong>{ins.testItems.reduce((a, b) => a + b.points, 0)}</strong>. La clave no se incluye en el texto de la prueba; se exporta en una hoja aparte al final.</p>
          {ins.testItems.map((item, i) => (
            <div key={item.id} className="space-y-2 rounded-xl border border-olive-200 bg-olive-50 p-3">
              <div className="flex gap-2">
                <textarea className="input" aria-label={`Enunciado ${i + 1}`} placeholder={`Pregunta ${i + 1}`} maxLength={1500} value={item.statement} onChange={(e) => edit((x) => { x.testItems[i].statement = e.target.value; })} />
                <button className="icon-btn" aria-label="Eliminar pregunta" onClick={() => edit((x) => { x.testItems.splice(i, 1); })}><Trash2 className="size-4" /></button>
              </div>
              {item.alternatives.map((a, j) => (
                <div key={a.id} className="flex items-center gap-2">
                  <input type="radio" name={`key-${item.id}`} aria-label="Respuesta correcta" className="size-4 accent-olive-600" checked={item.correctId === a.id} onChange={() => edit((x) => { x.testItems[i].correctId = a.id; })} />
                  <input className="input" aria-label={`Alternativa ${j + 1}`} maxLength={600} value={a.text} onChange={(e) => edit((x) => { x.testItems[i].alternatives[j].text = e.target.value; })} />
                  <button className="icon-btn" aria-label="Quitar alternativa" disabled={item.alternatives.length <= 2} onClick={() => edit((x) => { x.testItems[i].alternatives.splice(j, 1); if (x.testItems[i].correctId === a.id) x.testItems[i].correctId = ""; })}><Trash2 className="size-4" /></button>
                </div>
              ))}
              <div className="flex flex-wrap items-center gap-3">
                <button className="btn-ghost" disabled={item.alternatives.length >= 8} onClick={() => edit((x) => { x.testItems[i].alternatives.push({ id: uid("a"), text: "" }); })}><Plus className="size-4" /> Alternativa</button>
                <label className="text-sm">Puntaje <input type="number" min={0} max={100} step={0.5} className="input inline-block w-24" value={item.points} onChange={(e) => edit((x) => { x.testItems[i].points = Math.min(100, Math.max(0, Number(e.target.value) || 0)); })} /></label>
                {!item.correctId && <span className="badge bg-amber-100 text-amber-800">Falta marcar la clave</span>}
              </div>
            </div>
          ))}
          <button className="btn-ghost" onClick={() => edit((x) => { x.testItems.push({ id: uid("t"), statement: "", alternatives: [1, 2, 3, 4].map(() => ({ id: uid("a"), text: "" })), correctId: "", points: 1 }); })}><Plus className="size-4" /> Pregunta</button>
        </section>
      )}
      <section className="card"><Field label="Observaciones" area value={ins.observations} onChange={(v) => edit((x) => { x.observations = v; })} /></section>
    </div>
  );
}
