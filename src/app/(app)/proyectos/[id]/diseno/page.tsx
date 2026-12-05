"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { useProject } from "@/components/ProjectStore";
import { SurveyView } from "@/components/Survey";
import { Field, PageHeader } from "@/components/ui";
import { toSnapshot } from "@/lib/trace";
import type { Design } from "@/lib/types";

const LAYOUTS: [Design["layout"], string, string][] = [
  ["clasico", "Clásico", "Opciones en fila"],
  ["tarjetas", "Tarjetas", "Una opción debajo de otra"],
  ["visual", "Visual", "Iconos e imágenes grandes"],
];

function Switch({ label, help, checked, onChange }: { label: string; help: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-left">
      <span><span className="block text-sm font-semibold">{label}</span><span className="text-xs text-slate-600">{help}</span></span>
      <span className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${checked ? "bg-olive-600" : "bg-slate-300"}`}><span className={`size-5 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : ""}`} /></span>
    </button>
  );
}

export default function Diseno() {
  const { project, setCore } = useProject();
  const d = project.core.design;
  const set = (p: Partial<Design>) => setCore((c) => { Object.assign(c.design, p); });
  const [view, setView] = useState<"form" | "consent">("form");
  const sample = project.questions.length
    ? project.questions.slice(0, 2)
    : [{ id: "muestra", indicatorId: "", text: "Pregunta de ejemplo", scaleId: project.scales[0].id, required: true, aiGenerated: false, reviewed: true, justification: "" }];
  return (
    <>
      <PageHeader title="Diseño del cuestionario" />
      <div className="grid gap-8 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-2 font-semibold">1. Elige un estilo</h2>
            <div className="grid gap-3">
              {LAYOUTS.map(([id, name, desc]) => (
                <button key={id} aria-pressed={d.layout === id} onClick={() => set({ layout: id })} className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-3 text-left transition ${d.layout === id ? "border-violet-600 bg-violet-50" : "border-slate-200 hover:border-olive-500"}`}>
                  <img src={`/diseno/estilo-${id}.webp`} alt="" width={600} height={450} className="aspect-4/3 w-36 shrink-0 rounded-xl border border-slate-200 object-cover sm:w-44" />
                  <span><span className="block text-sm font-semibold">{name}</span><span className="text-xs text-slate-600">{desc}</span></span>
                </button>
              ))}
            </div>
          </section>
          <section className="space-y-2">
            <h2 className="font-semibold">2. Ayudas para quien responde</h2>
            <Switch label="Barra de progreso" help="Muestra cuánto falta para terminar." checked={d.showProgress} onChange={(v) => set({ showProgress: v })} />
            <Switch label="Ilustraciones" help="Imagen de portada y de agradecimiento." checked={d.showImages !== false} onChange={(v) => set({ showImages: v })} />
            <Switch label="Numerar las preguntas" help="Pone 1, 2, 3 delante de cada una." checked={d.showNumbers} onChange={(v) => set({ showNumbers: v })} />
          </section>
          <section className="space-y-4">
            <h2 className="font-semibold">3. Textos</h2>
            <Field label="Bienvenida (antes del consentimiento)" area value={d.presentation} onChange={(v) => set({ presentation: v })} />
            <Field label="Instrucciones (antes de las preguntas)" area value={d.instructions} onChange={(v) => set({ instructions: v })} />
            <Field label="Agradecimiento (al terminar)" area value={d.thanks} onChange={(v) => set({ thanks: v })} />
          </section>
        </div>
        <section aria-label="Vista previa en vivo">
          <div className="xl:sticky xl:top-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Vista en vivo</h2>
              <div className="flex gap-1">
                <button aria-pressed={view === "consent"} className={view === "consent" ? "btn-violet" : "btn-ghost"} onClick={() => setView("consent")}>Bienvenida</button>
                <button aria-pressed={view === "form"} className={view === "form" ? "btn-violet" : "btn-ghost"} onClick={() => setView("form")}>Preguntas</button>
              </div>
            </div>
            <div className="max-h-[75vh] overflow-y-auto rounded-3xl border border-slate-200 bg-slate-100 p-3">
              {/* Reducida para que se vea como en una pantalla de computadora. */}
              <div className="[zoom:0.7]"><SurveyView key={`${d.layout}-${view}`} initialStarted={view === "form"} snapshot={{ ...toSnapshot(project), questions: sample, scales: project.scales }} /></div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
