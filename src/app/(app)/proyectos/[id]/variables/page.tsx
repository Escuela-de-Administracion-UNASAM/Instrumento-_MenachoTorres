"use client";

import { Plus, Trash2 } from "lucide-react";
import { useProject } from "@/components/ProjectStore";
import { Field, PageHeader } from "@/components/ui";
import { uid } from "@/lib/ids";
import type { Variable } from "@/lib/types";

export default function Variables() {
  const { project, setCore, setQuestions } = useProject();
  const edit = (vid: string, fn: (v: Variable) => void) => setCore((d) => { fn(d.variables.find((v) => v.id === vid)!); });
  const unassign = (ids: string[]) => setQuestions((qs) => qs.map((q) => (ids.includes(q.indicatorId) ? { ...q, indicatorId: "" } : q)));
  const confirmRemove = (what: string, ids: string[]) => {
    const n = project.questions.filter((q) => ids.includes(q.indicatorId)).length;
    return confirm(`¿Eliminar ${what}?${n ? ` ${n} pregunta(s) quedarán sin indicador (no se borran).` : ""}`);
  };
  const add = () => setCore((d) => {
    d.variables.push({ id: uid("v"), name: "", conceptual: "", operational: "", measurementScale: "Ordinal", dimensions: [{ id: uid("d"), name: "", indicators: [{ id: uid("i"), name: "" }] }] });
  });
  return (
    <>
      <PageHeader title="Variables">
        <button className="btn-primary" onClick={add}><Plus className="size-4" /> Agregar variable</button>
      </PageHeader>
      {!project.core.variables.length && (
        <div className="card space-y-3 text-center">
          <p className="font-semibold">Empieza con tu primera variable</p>
          <p className="text-sm text-slate-600">Crearemos los espacios para su primera dimensión e indicador; solo tienes que escribir los nombres.</p>
          <button className="btn-primary" onClick={add}><Plus className="size-4" /> Agregar mi primera variable</button>
        </div>
      )}
      <div className="space-y-4">
        {project.core.variables.map((v, i) => (
          <section key={v.id} className="card animate-fade space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="badge bg-violet-100 text-violet-800">Variable {i + 1}</h2>
              <button className="btn-danger" onClick={() => {
                const ids = v.dimensions.flatMap((d) => d.indicators.map((x) => x.id));
                if (!confirmRemove("la variable", ids)) return;
                unassign(ids);
                setCore((d) => { d.variables = d.variables.filter((x) => x.id !== v.id); });
              }}><Trash2 className="size-4" /> Eliminar variable</button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Nombre de la variable" value={v.name} onChange={(t) => edit(v.id, (x) => { x.name = t; })} />
              <Field label="Escala de medición" value={v.measurementScale} options={["Nominal", "Ordinal", "De intervalo", "De razón"]} onChange={(t) => edit(v.id, (x) => { x.measurementScale = t; })} />
              <Field label="Definición conceptual" area value={v.conceptual} onChange={(t) => edit(v.id, (x) => { x.conceptual = t; })} />
              <Field label="Definición operacional" area value={v.operational} onChange={(t) => edit(v.id, (x) => { x.operational = t; })} />
            </div>
            {v.dimensions.map((dim) => (
              <div key={dim.id} className="rounded-xl border border-olive-200 bg-olive-50 p-3">
                <div className="flex items-end gap-2">
                  <Field className="flex-1" label="Dimensión" value={dim.name} onChange={(t) => edit(v.id, (x) => { x.dimensions.find((y) => y.id === dim.id)!.name = t; })} />
                  <button className="icon-btn" aria-label="Eliminar dimensión" onClick={() => {
                    const ids = dim.indicators.map((x) => x.id);
                    if (!confirmRemove("la dimensión", ids)) return;
                    unassign(ids);
                    edit(v.id, (x) => { x.dimensions = x.dimensions.filter((y) => y.id !== dim.id); });
                  }}><Trash2 className="size-4" /></button>
                </div>
                <div className="mt-3 space-y-2 border-l-2 border-olive-200 pl-3">
                  {dim.indicators.map((ind) => (
                    <div key={ind.id} className="flex gap-2">
                      <input className="input" aria-label="Indicador" placeholder="Indicador" maxLength={300} value={ind.name}
                        onChange={(e) => edit(v.id, (x) => { x.dimensions.find((y) => y.id === dim.id)!.indicators.find((z) => z.id === ind.id)!.name = e.target.value; })} />
                      <button className="icon-btn" aria-label="Eliminar indicador" onClick={() => {
                        if (!confirmRemove("el indicador", [ind.id])) return;
                        unassign([ind.id]);
                        edit(v.id, (x) => { const y = x.dimensions.find((y) => y.id === dim.id)!; y.indicators = y.indicators.filter((z) => z.id !== ind.id); });
                      }}><Trash2 className="size-4" /></button>
                    </div>
                  ))}
                  <button className="btn-ghost" onClick={() => edit(v.id, (x) => { x.dimensions.find((y) => y.id === dim.id)!.indicators.push({ id: uid("i"), name: "" }); })}><Plus className="size-4" /> Indicador</button>
                </div>
              </div>
            ))}
            <button className="btn-ghost" onClick={() => edit(v.id, (x) => { x.dimensions.push({ id: uid("d"), name: "", indicators: [] }); })}><Plus className="size-4" /> Dimensión</button>
          </section>
        ))}
      </div>
    </>
  );
}
