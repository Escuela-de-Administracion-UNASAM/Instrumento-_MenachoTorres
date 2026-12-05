"use client";

import { ClipboardCheck, Download, Eye, FileSearch, GraduationCap, MessagesSquare, Plus, SlidersHorizontal, Trash2, X } from "lucide-react";
import { useState } from "react";
import { useProject } from "@/components/ProjectStore";
import { Field, Modal, PageHeader, Row, Tabs, TextList } from "@/components/ui";
import { download } from "@/lib/download";
import { uid } from "@/lib/ids";
import { SPECS, newInstrument } from "@/lib/instruments";
import { INSTRUMENT_TYPES, type Instrument, type InstrumentType } from "@/lib/types";

const ABOUT: Record<InstrumentType, [React.ElementType, string]> = {
  entrevista: [MessagesSquare, "Preguntas principales y de profundización."],
  observacion: [Eye, "Registro de lo que observas, por categorías."],
  documental: [FileSearch, "Análisis de documentos por aspectos."],
  cotejo: [ClipboardCheck, "Indica si cada criterio se cumple o no."],
  valoracion: [SlidersHorizontal, "Califica cada criterio por niveles."],
  prueba: [GraduationCap, "Preguntas con alternativas, clave y puntaje."],
};

function Catalog({ onPick }: { onPick: (t: InstrumentType) => void }) {
  return (
    <ul className="grid border-t border-slate-200 sm:grid-cols-2 sm:gap-x-6">
      {INSTRUMENT_TYPES.map((t) => {
        const [Icon, about] = ABOUT[t];
        return (
          <li key={t} className="border-b border-slate-200">
            <button type="button" onClick={() => onPick(t)} className="group flex w-full cursor-pointer items-center gap-3 px-1 py-4 text-left transition hover:bg-olive-50 focus-visible:outline-2 focus-visible:outline-violet-500">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-olive-100 text-olive-700 transition group-hover:bg-olive-600 group-hover:text-white"><Icon className="size-5" /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{SPECS[t].name}</span><span className="block text-xs text-slate-600">{about}</span></span>
              <Plus aria-hidden className="size-4 shrink-0 text-slate-400" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default function Instrumentos() {
  const { project, setCore, flush } = useProject();
  const list = project.core.instruments;
  const [selected, setSelected] = useState("");
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState("");
  const current = list.find((i) => i.id === selected) ?? list[0];
  const full = list.length >= 30;
  const create = (t: InstrumentType) => { const n = newInstrument(t); setCore((d) => { d.instruments.push(n); }); setSelected(n.id); setPicking(false); };
  const get = async (format: "pdf" | "docx") => { setError(""); if (await flush()) await download(`/api/projects/${project.id}/export?format=${format}&doc=instrument&ref=${current.id}`).catch((e) => setError(e.message)); else setError("No se pudo guardar el proyecto."); };

  return (
    <>
      <PageHeader title="Otros instrumentos" description="Cada tipo tiene su propia estructura.">
        {!!list.length && <button className="btn-primary" disabled={full} onClick={() => setPicking(true)}><Plus className="size-4" /> Nuevo instrumento</button>}
      </PageHeader>
      {picking && <Modal title="¿Qué instrumento necesitas?" onClose={() => setPicking(false)}><Catalog onPick={create} /></Modal>}
      {!current ? (
        <section>
          <h2 className="mb-3 font-semibold">Elige el tipo para crear el primero</h2>
          <Catalog onPick={create} />
        </section>
      ) : (
        <div className="grid gap-8 xl:grid-cols-[14rem_minmax(0,1fr)]">
          <nav aria-label="Tus instrumentos" className="min-w-0">
            <p className="label">Tus instrumentos</p>
            <ul className="flex gap-1 overflow-x-auto xl:flex-col">
              {list.map((i) => {
                const [Icon] = ABOUT[i.type];
                const on = i.id === current.id;
                return (
                  <li key={i.id} className="shrink-0">
                    <button aria-current={on ? "true" : undefined} onClick={() => setSelected(i.id)} className={`flex w-56 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition xl:w-full ${on ? "bg-slate-100" : "hover:bg-slate-50"}`}>
                      <Icon aria-hidden className={`size-5 shrink-0 ${on ? "text-olive-700" : "text-slate-400"}`} />
                      <span className="min-w-0"><span className={`block truncate text-sm ${on ? "font-semibold" : ""}`}>{i.title || SPECS[i.type].name}</span><span className="block truncate text-xs text-slate-500">{SPECS[i.type].name}</span></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-end gap-3">
              <label className="min-w-56 flex-1">
                <span className="label text-olive-700">{SPECS[current.type].name}</span>
                <input className="input-line text-xl font-semibold" aria-label="Título del instrumento" placeholder="Título del instrumento" maxLength={300} value={current.title} onChange={(e) => setCore((d) => { d.instruments.find((i) => i.id === current.id)!.title = e.target.value; })} />
              </label>
              <div className="flex gap-1">
                <button className="btn-ghost" onClick={() => void get("pdf")}><Download className="size-4" /> PDF</button>
                <button className="btn-ghost" onClick={() => void get("docx")}><Download className="size-4" /> Word</button>
                <button className="icon-btn hover:bg-red-50 hover:text-red-700" aria-label="Eliminar instrumento" title="Eliminar instrumento" onClick={() => { if (confirm("¿Eliminar este instrumento?")) setCore((d) => { d.instruments = d.instruments.filter((i) => i.id !== current.id); }); }}><Trash2 className="size-4" /></button>
              </div>
            </div>
            {error && <p className="alert-error mb-3" role="alert">{error}</p>}
            <Editor key={current.id} ins={current} />
          </div>
        </div>
      )}
    </>
  );
}

function Editor({ ins }: { ins: Instrument }) {
  const { setCore } = useProject();
  const spec = SPECS[ins.type];
  const edit = (fn: (x: Instrument) => void) => setCore((d) => fn(d.instruments.find((i) => i.id === ins.id)!));
  const [tab, setTab] = useState("datos");
  const [openId, setOpenId] = useState("");
  const toggle = (id: string) => setOpenId(openId === id ? "" : id);
  const scaled = ins.type === "observacion" || ins.type === "cotejo" || ins.type === "valoracion";
  const count = spec.interview ? ins.mainQuestions.length + ins.probingQuestions.length : spec.test ? ins.testItems.length : ins.rows.length;
  const points = ins.testItems.reduce((a, b) => a + b.points, 0);
  const noKey = ins.testItems.filter((x) => !x.correctId).length;
  const addRow = () => { const id = uid("w"); edit((x) => { x.rows.push({ id, cells: {} }); }); setOpenId(id); };
  const addItem = () => { const id = uid("t"); edit((x) => { x.testItems.push({ id, statement: "", alternatives: [1, 2, 3, 4].map(() => ({ id: uid("a"), text: "" })), correctId: "", points: 1 }); }); setOpenId(id); };
  const remove = "btn-text text-slate-500 hover:bg-red-50 hover:text-red-700";

  return (
    <>
      <Tabs label="Partes del instrumento" value={tab} onChange={setTab} tabs={[
        { id: "datos", label: "Encabezado", hint: "Datos e indicaciones" },
        { id: "contenido", label: spec.interview || spec.test ? "Preguntas" : "Filas a evaluar", hint: `${count} agregadas` },
        { id: "cierre", label: "Observaciones", hint: ins.observations.trim() ? "Con notas" : "Opcional" },
      ]} />
      <section key={tab} role="tabpanel" className="animate-slide">
        {tab === "datos" && (
          <div className="space-y-6">
            <div>
              <h3 className="mb-1 font-semibold">Datos generales</h3>
              <p className="mb-3 text-sm text-slate-600">Deja el valor en blanco para llenarlo a mano en el documento impreso.</p>
              <ul className="border-y border-slate-300">
                {ins.fields.map((f, i) => (
                  <li key={f.id} className="flex items-center gap-2 border-t border-slate-200 first:border-t-0">
                    <input className="w-2/5 self-stretch bg-slate-100 px-3 py-2.5 text-sm font-semibold outline-none focus:bg-olive-100" aria-label="Nombre del dato" maxLength={200} value={f.label} onChange={(e) => edit((x) => { x.fields[i].label = e.target.value; })} />
                    <input className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-sm outline-none focus:bg-olive-50" aria-label={f.label} placeholder="En blanco para llenar" maxLength={1000} value={f.value} onChange={(e) => edit((x) => { x.fields[i].value = e.target.value; })} />
                    <button className="icon-btn" aria-label={`Quitar ${f.label}`} onClick={() => edit((x) => { x.fields.splice(i, 1); })}><X className="size-4" /></button>
                  </li>
                ))}
              </ul>
              <button className="btn-text mt-2" disabled={ins.fields.length >= 30} onClick={() => edit((x) => { x.fields.push({ id: uid("f"), label: "Nuevo dato", value: "" }); })}><Plus className="size-4" /> Agregar dato</button>
            </div>
            <Field label="Objetivo" area value={ins.objective} onChange={(v) => edit((x) => { x.objective = v; })} />
            <Field label="Instrucciones" area value={ins.instructions} onChange={(v) => edit((x) => { x.instructions = v; })} />
          </div>
        )}
        {tab === "contenido" && spec.interview && (
          <div className="space-y-8">
            <TextList label="Preguntas principales" addLabel="Agregar pregunta" items={ins.mainQuestions} onChange={(v) => edit((x) => { x.mainQuestions = v; })} />
            <TextList label="Preguntas de profundización" addLabel="Agregar pregunta" items={ins.probingQuestions} onChange={(v) => edit((x) => { x.probingQuestions = v; })} />
          </div>
        )}
        {tab === "contenido" && !!spec.columns.length && (
          <>
            {scaled && (
              <fieldset className="mb-6">
                <legend className="label">Niveles de la escala</legend>
                <div className="flex flex-wrap items-center gap-2">
                  {ins.levels.map((level, i) => (
                    <span key={i} className="flex items-center rounded-full bg-slate-100 pl-3 pr-1">
                      <input className="w-28 bg-transparent py-1.5 text-sm font-medium outline-none focus:underline" aria-label={`Nivel ${i + 1}`} maxLength={100} value={level} onChange={(e) => edit((x) => { x.levels[i] = e.target.value; })} />
                      <button className="icon-btn p-1" aria-label={`Quitar nivel ${level}`} onClick={() => edit((x) => { x.levels.splice(i, 1); })}><X className="size-3.5" /></button>
                    </span>
                  ))}
                  <button className="btn-text" disabled={ins.levels.length >= 10} onClick={() => edit((x) => { x.levels.push(""); })}><Plus className="size-4" /> Nivel</button>
                </div>
              </fieldset>
            )}
            {ins.rows.length ? (
              <ol className="border-y border-slate-300">
                {ins.rows.map((row, i) => {
                  const [first, ...rest] = spec.columns;
                  return (
                    <Row key={row.id} n={i + 1} title={row.cells[first[0]] ?? ""} empty={`${first[1]} sin completar`} open={openId === row.id} onToggle={() => toggle(row.id)}
                      meta={rest.filter(([k]) => row.cells[k]?.trim()).map(([k, label]) => <span key={k} className="max-w-52 truncate">{label}: {row.cells[k]}</span>)}>
                      <div className="grid gap-4 md:grid-cols-2">
                        {spec.columns.map(([key, label]) => <Field key={key} label={label} maxLength={1000} value={row.cells[key] ?? ""} onChange={(v) => edit((x) => { x.rows[i].cells[key] = v; })} />)}
                      </div>
                      <div className="text-right"><button className={remove} onClick={() => edit((x) => { x.rows.splice(i, 1); })}><Trash2 className="size-4" /> Eliminar fila</button></div>
                    </Row>
                  );
                })}
              </ol>
            ) : <p className="border-y border-slate-200 py-8 text-center text-sm text-slate-600">Agrega la primera fila: cada una es un aspecto que vas a evaluar.</p>}
            <button className="btn-primary mt-4" disabled={ins.rows.length >= 150} onClick={addRow}><Plus className="size-4" /> Agregar fila</button>
          </>
        )}
        {tab === "contenido" && spec.test && (
          <>
            <div className="mb-4 flex flex-wrap items-baseline gap-x-6 gap-y-1">
              <p><span className="text-3xl font-light tabular-nums">{points}</span> <span className="text-sm text-slate-600">puntos en total</span></p>
              {!!noKey && <p className="text-sm font-medium text-amber-800">{noKey} sin clave marcada</p>}
              <p className="w-full text-xs text-slate-500">La clave no se incluye en el texto de la prueba; se exporta en una hoja aparte al final.</p>
            </div>
            {!!ins.testItems.length && (
              <ol className="border-y border-slate-300">
                {ins.testItems.map((item, i) => (
                  <Row key={item.id} n={i + 1} title={item.statement} empty="Pregunta sin enunciado" open={openId === item.id} onToggle={() => toggle(item.id)}
                    meta={<><span>{item.points} {item.points === 1 ? "punto" : "puntos"}</span><span>{item.alternatives.length} alternativas</span>{!item.correctId && <span className="flex items-center gap-1.5 font-semibold text-amber-800"><span aria-hidden className="size-1.5 rounded-full bg-amber-500" />Falta marcar la clave</span>}</>}>
                    <label className="block"><span className="label">Enunciado</span>
                      <textarea className="input text-base" aria-label={`Enunciado ${i + 1}`} maxLength={1500} value={item.statement} onChange={(e) => edit((x) => { x.testItems[i].statement = e.target.value; })} />
                    </label>
                    <fieldset>
                      <legend className="label">Alternativas · marca la correcta</legend>
                      <ul className="space-y-1">
                        {item.alternatives.map((a, j) => {
                          const on = item.correctId === a.id;
                          const letter = String.fromCharCode(65 + j);
                          return (
                            <li key={a.id} className="flex items-center gap-2">
                              <label className={`flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-sm font-bold transition has-focus-visible:ring-2 has-focus-visible:ring-violet-500 ${on ? "bg-olive-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-300 hover:ring-olive-600"}`}>
                                <input type="radio" className="sr-only" name={`key-${item.id}`} aria-label={`La alternativa ${letter} es la correcta`} checked={on} onChange={() => edit((x) => { x.testItems[i].correctId = a.id; })} />{letter}
                              </label>
                              <input className="input-line text-sm" aria-label={`Alternativa ${letter}`} placeholder={`Alternativa ${letter}`} maxLength={600} value={a.text} onChange={(e) => edit((x) => { x.testItems[i].alternatives[j].text = e.target.value; })} />
                              <button className="icon-btn" aria-label={`Quitar alternativa ${letter}`} disabled={item.alternatives.length <= 2} onClick={() => edit((x) => { x.testItems[i].alternatives.splice(j, 1); if (x.testItems[i].correctId === a.id) x.testItems[i].correctId = ""; })}><X className="size-4" /></button>
                            </li>
                          );
                        })}
                      </ul>
                      <button className="btn-text mt-2" disabled={item.alternatives.length >= 8} onClick={() => edit((x) => { x.testItems[i].alternatives.push({ id: uid("a"), text: "" }); })}><Plus className="size-4" /> Alternativa</button>
                    </fieldset>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
                      <label className="flex items-center gap-2 text-sm">Puntaje <input type="number" min={0} max={100} step={0.5} className="input w-24" value={item.points} onChange={(e) => edit((x) => { x.testItems[i].points = Math.min(100, Math.max(0, Number(e.target.value) || 0)); })} /></label>
                      <button className={remove} onClick={() => edit((x) => { x.testItems.splice(i, 1); })}><Trash2 className="size-4" /> Eliminar pregunta</button>
                    </div>
                  </Row>
                ))}
              </ol>
            )}
            <button className="btn-primary mt-4" disabled={ins.testItems.length >= 100} onClick={addItem}><Plus className="size-4" /> Agregar pregunta</button>
          </>
        )}
        {tab === "cierre" && <Field label="Observaciones" area value={ins.observations} onChange={(v) => edit((x) => { x.observations = v; })} />}
      </section>
    </>
  );
}
