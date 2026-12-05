"use client";

import { Plus, Table2, Trash2 } from "lucide-react";
import { useState } from "react";
import { OperationalMatrix } from "@/components/OperationalMatrix";
import { useProject } from "@/components/ProjectStore";
import { Field, PageHeader, Tabs } from "@/components/ui";
import { uid } from "@/lib/ids";
import type { Variable } from "@/lib/types";

const MEASURES: [string, string][] = [
  ["Nominal", "Categorías sin orden, como el distrito."],
  ["Ordinal", "Categorías con orden, como de «Nunca» a «Siempre»."],
  ["De intervalo", "Distancias iguales y sin cero real, como la temperatura."],
  ["De razón", "Cantidades con cero real, como la edad."],
];
export default function Variables() {
  const { project, setCore, setQuestions } = useProject();
  const [focus, setFocus] = useState("");
  const [selected, setSelected] = useState("");
  const edit = (vid: string, fn: (v: Variable) => void) => setCore((d) => { fn(d.variables.find((v) => v.id === vid)!); });
  const unassign = (ids: string[]) => setQuestions((qs) => qs.map((q) => (ids.includes(q.indicatorId) ? { ...q, indicatorId: "" } : q)));
  const confirmRemove = (what: string, ids: string[]) => {
    const n = project.questions.filter((q) => ids.includes(q.indicatorId)).length;
    return confirm(`¿Eliminar ${what}?${n ? ` ${n} pregunta(s) quedarán sin indicador (no se borran).` : ""}`);
  };
  const newDimension = () => ({ id: uid("d"), name: "", indicators: [{ id: uid("i"), name: "" }] });
  const add = () => {
    const id = uid("v");
    setSelected(id);
    setCore((d) => { d.variables.push({ id, name: "", conceptual: "", operational: "", measurementScale: "Ordinal", dimensions: [newDimension()] }); });
  };
  const addIndicator = (vid: string, did: string) => {
    const id = uid("i");
    setFocus(id);
    edit(vid, (x) => { x.dimensions.find((y) => y.id === did)!.indicators.push({ id, name: "" }); });
  };
  const variables = project.core.variables;
  const i = Math.max(0, variables.findIndex((x) => x.id === selected));
  const v = variables[i];
  const incomplete = (x: Variable) => !x.name.trim() || x.dimensions.some((d) => !d.name.trim() || d.indicators.some((z) => !z.name.trim()));
  const questionsOf = (ids: string[]) => project.questions.filter((q) => ids.includes(q.indicatorId)).length;
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  if (!v) return (
    <>
      <PageHeader title="Variables" />
      <div className="py-12 text-center">
        <p className="text-lg font-semibold">Empieza con tu primera variable</p>
        <p className="mb-4 text-sm text-slate-600">Escribe tres nombres: variable, dimensión e indicador.</p>
        <button data-pendiente="dato" className="btn-primary" onClick={add}><Plus className="size-4" /> Agregar mi primera variable</button>
      </div>
    </>
  );
  const ids = v.dimensions.flatMap((d) => d.indicators.map((x) => x.id));
  const name = v.name.trim() || `Variable ${i + 1}`;
  return (
    <>
      <PageHeader title="Variables" />
      <a href="#matriz" className="btn-text -mt-2 mb-3 -ml-2"><Table2 className="size-4" /> Ver la matriz de operacionalización</a>
      <Tabs label="Tus variables" value={v.id} onChange={setSelected}
        tabs={variables.map((x, n) => ({ id: x.id, label: x.name.trim() || `Variable ${n + 1}`, hint: `Variable ${n + 1}`, pending: incomplete(x) }))}>
        <button className="btn-text" onClick={add}><Plus className="size-4" /> Otra variable</button>
      </Tabs>
      <section key={v.id} role="tabpanel" aria-label={name} className="animate-fade">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-60 flex-1">
            <span className="label text-olive-700">Variable {i + 1} · lo que quieres medir <span className="text-red-700">*</span></span>
            <input required className="input-line text-xl font-semibold" placeholder="Escribe el nombre de la variable" maxLength={300} value={v.name} onChange={(e) => edit(v.id, (x) => { x.name = e.target.value; })} />
          </label>
          <button className="btn-text text-red-700 hover:bg-red-50" onClick={() => {
            if (!confirmRemove("la variable", ids)) return;
            unassign(ids);
            setCore((d) => { d.variables = d.variables.filter((x) => x.id !== v.id); });
          }}><Trash2 className="size-4" /> Eliminar variable</button>
        </div>
        <p className="mt-2 text-sm text-slate-500">{plural(v.dimensions.length, "dimensión", "dimensiones")} · {plural(ids.length, "indicador", "indicadores")} · {plural(questionsOf(ids), "pregunta")}</p>

        <div className="mt-6 grid gap-x-6 gap-y-4 md:grid-cols-2">
          <Field area label="Definición conceptual (qué es, según la teoría)" value={v.conceptual} onChange={(t) => edit(v.id, (x) => { x.conceptual = t; })} />
          <Field area label="Definición operacional (cómo la medirás)" value={v.operational} onChange={(t) => edit(v.id, (x) => { x.operational = t; })} />
        </div>
        <fieldset className="mt-4">
          <legend className="label">Escala de medición</legend>
          <div className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
            {MEASURES.map(([m]) => (
              <button key={m} type="button" aria-pressed={v.measurementScale === m} onClick={() => edit(v.id, (x) => { x.measurementScale = m; })}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition ${v.measurementScale === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>{m}</button>
            ))}
          </div>
          <p className="mt-1.5 text-sm text-slate-600">{MEASURES.find(([n]) => n === v.measurementScale)?.[1]}</p>
        </fieldset>

        <h2 className="mt-10 font-semibold">Cómo se divide «{name}»</h2>
        <p className="mb-3 text-sm text-slate-600">Cada fila es una dimensión. A su derecha están los indicadores que le pertenecen.</p>
        <div className="border-y border-slate-300">
          <div aria-hidden className="hidden grid-cols-[minmax(0,2fr)_minmax(0,3fr)] bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-600 md:grid">
            <span className="px-4 py-2">Dimensión</span><span className="px-4 py-2">Sus indicadores</span>
          </div>
          {v.dimensions.map((dim, j) => {
            const dimName = dim.name.trim() || `dimensión ${i + 1}.${j + 1}`;
            const dimIds = dim.indicators.map((x) => x.id);
            return (
              <div key={dim.id} className="grid border-t border-slate-200 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <div className="bg-slate-50 p-4">
                  <span className="label"><span className="md:sr-only">Dimensión </span>{i + 1}.{j + 1}</span>
                  <input required className="input-line font-semibold" aria-label={`Dimensión ${i + 1}.${j + 1}`} placeholder="Nombre de la dimensión" maxLength={300} value={dim.name}
                    onChange={(e) => edit(v.id, (x) => { x.dimensions.find((y) => y.id === dim.id)!.name = e.target.value; })} />
                  <button className="btn-text mt-3 -ml-2 text-slate-500 hover:bg-red-50 hover:text-red-700" onClick={() => {
                    if (!confirmRemove("la dimensión", dimIds)) return;
                    unassign(dimIds);
                    edit(v.id, (x) => { x.dimensions = x.dimensions.filter((y) => y.id !== dim.id); });
                  }}><Trash2 className="size-4" /> Quitar dimensión</button>
                </div>
                <div className="p-4">
                  <span className="label md:sr-only">Indicadores de {dimName}</span>
                  <ul>
                    {dim.indicators.map((ind, k) => {
                      const count = questionsOf([ind.id]);
                      return (
                        <li key={ind.id} className="relative flex items-center gap-3 pb-2 pl-6 before:absolute before:left-1 before:top-0 before:h-full before:border-l before:border-slate-300 after:absolute after:left-1 after:top-5 after:w-3.5 after:border-t after:border-slate-300">
                          <span className="w-10 shrink-0 text-xs tabular-nums text-slate-500">{i + 1}.{j + 1}.{k + 1}</span>
                          <div className="min-w-0 flex-1">
                            <input className="input-line text-sm" aria-label={`Indicador ${i + 1}.${j + 1}.${k + 1}`} placeholder="Nombre del indicador" maxLength={300} value={ind.name} autoFocus={focus === ind.id}
                              onKeyDown={(e) => { if (e.key === "Enter" && ind.name.trim()) addIndicator(v.id, dim.id); }}
                              onChange={(e) => edit(v.id, (x) => { x.dimensions.find((y) => y.id === dim.id)!.indicators.find((z) => z.id === ind.id)!.name = e.target.value; })} />
                          </div>
                          <span className={`shrink-0 text-xs ${count ? "font-medium text-olive-700" : "text-slate-400"}`}>{plural(count, "pregunta")}</span>
                          <button className="icon-btn" aria-label="Eliminar indicador" title="Eliminar indicador" onClick={() => {
                            if (!confirmRemove("el indicador", [ind.id])) return;
                            unassign([ind.id]);
                            edit(v.id, (x) => { const y = x.dimensions.find((y) => y.id === dim.id)!; y.indicators = y.indicators.filter((z) => z.id !== ind.id); });
                          }}><Trash2 className="size-4" /></button>
                        </li>
                      );
                    })}
                    <li className="relative pl-6 before:absolute before:left-1 before:top-0 before:h-1/2 before:border-l before:border-slate-300 after:absolute after:left-1 after:top-1/2 after:w-3.5 after:border-t after:border-slate-300">
                      <button className="btn-text" onClick={() => addIndicator(v.id, dim.id)}><Plus className="size-4" /> Agregar indicador a {dim.name.trim() ? `«${dimName}»` : "esta dimensión"}</button>
                    </li>
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
        <button data-pendiente={ids.length ? undefined : "dato"} className="btn-ghost mt-4" onClick={() => edit(v.id, (x) => { x.dimensions.push(newDimension()); })}><Plus className="size-4" /> Agregar dimensión a «{name}»</button>
      </section>
      <OperationalMatrix />
    </>
  );
}
