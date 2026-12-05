"use client";

import { useProject } from "@/components/ProjectStore";
import { SurveyView } from "@/components/Survey";
import { Field, PageHeader, Toggle } from "@/components/ui";
import { toSnapshot } from "@/lib/trace";
import type { Design } from "@/lib/types";

const LAYOUTS: [Design["layout"], string, string][] = [
  ["clasico", "Clásico", "Opciones en horizontal"],
  ["tarjetas", "Tarjetas", "Una opción por tarjeta"],
  ["visual", "Visual", "Iconos e imágenes grandes"],
];

export default function Diseno() {
  const { project, setCore } = useProject();
  const d = project.core.design;
  const set = (p: Partial<Design>) => setCore((c) => { Object.assign(c.design, p); });
  return (
    <>
      <PageHeader title="Diseño del cuestionario" />
      <section className="card mb-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {LAYOUTS.map(([id, name, desc]) => (
            <button key={id} aria-pressed={d.layout === id} onClick={() => set({ layout: id })} className={`cursor-pointer rounded-2xl border-2 p-4 text-left transition ${d.layout === id ? "border-violet-600 bg-violet-50" : "border-black/10 hover:border-olive-500"}`}>
              <span className="block font-semibold">{name}</span><span className="text-xs text-slate-500">{desc}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-6">
          <Toggle label="Barra de progreso" checked={d.showProgress} onChange={(v) => set({ showProgress: v })} />
          <Toggle label="Numeración" checked={d.showNumbers} onChange={(v) => set({ showNumbers: v })} />
        </div>
        <Field label="Presentación" area value={d.presentation} onChange={(v) => set({ presentation: v })} />
        <Field label="Instrucciones" area value={d.instructions} onChange={(v) => set({ instructions: v })} />
        <Field label="Agradecimiento" area value={d.thanks} onChange={(v) => set({ thanks: v })} />
      </section>
      <h2 className="mb-2 font-semibold">Muestra del diseño</h2>
      <SurveyView key={d.layout} initialStarted snapshot={{ ...toSnapshot(project), questions: project.questions.slice(0, 2), scales: project.scales }} />
    </>
  );
}
