"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";
import { useProject } from "@/components/ProjectStore";
import { Field, PageHeader, Tabs, TextList } from "@/components/ui";
import { CONFIG_SECTIONS, sectionMissing, type ConfigField } from "@/lib/guide";

const OPTIONS: Partial<Record<ConfigField, string[]>> = {
  approach: ["Cuantitativo", "Cualitativo", "Mixto"],
  researchType: ["Básica", "Aplicada", "Tecnológica"],
};
const WIDE: ConfigField[] = ["title", "population", "sample", "generalObjective"];

export default function Configuracion() {
  const { project, setCore } = useProject();
  const c = project.core.config;
  const [index, setIndex] = useState(0);
  const section = CONFIG_SECTIONS[index];
  return (
    <>
      <PageHeader title="Datos generales" />
      <Tabs label="Partes de los datos generales" value={section.id} onChange={(id) => setIndex(CONFIG_SECTIONS.findIndex((x) => x.id === id))}
        tabs={CONFIG_SECTIONS.map((x) => {
          const left = sectionMissing(c, x).length, total = x.fields.length + (x.objectives ? 1 : 0);
          return { id: x.id, label: x.title, hint: left ? `${total - left} de ${total} datos` : "Completo", done: !left, progress: (total - left) / total, pending: !!left };
        })} />
      <section key={section.id} role="tabpanel" aria-label={section.title} className="animate-slide">
        <p className="mb-5 text-sm text-slate-600">{section.intro} Los campos con * son obligatorios.</p>
        <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
          {section.fields.map(([key, label]) => (
            <Field key={key} required label={label} value={c[key]} onChange={(v) => setCore((d) => { d.config[key] = v; })}
              options={OPTIONS[key]} area={key === "population" || key === "sample" || key === "generalObjective"}
              className={WIDE.includes(key) ? "md:col-span-2" : ""} maxLength={key === "year" ? 10 : key === "researchType" || key === "approach" ? 100 : 300} />
          ))}
          {section.objectives && (
            <div className="md:col-span-2">
              <TextList label="Objetivos específicos * (al menos uno)" addLabel="Agregar objetivo" items={c.specificObjectives} onChange={(v) => setCore((d) => { d.config.specificObjectives = v; })} />
            </div>
          )}
        </div>
        <div className="mt-6 flex items-center justify-between gap-3">
          <button className="btn-text" disabled={!index} onClick={() => setIndex(index - 1)}><ArrowLeft className="size-4" /> Anterior</button>
          {index < CONFIG_SECTIONS.length - 1 && <button className="btn-violet" onClick={() => setIndex(index + 1)}>Continuar <ArrowRight className="size-4" /></button>}
        </div>
      </section>
    </>
  );
}
