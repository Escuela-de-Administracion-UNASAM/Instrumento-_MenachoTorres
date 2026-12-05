"use client";

import { useProject } from "@/components/ProjectStore";
import { Field, PageHeader, TextList } from "@/components/ui";
import type { Config } from "@/lib/types";

export default function Configuracion() {
  const { project, setCore } = useProject();
  const c = project.core.config;
  const f = (key: Exclude<keyof Config, "specificObjectives">, label: string, extra?: { area?: boolean; options?: string[]; className?: string }) => (
    <Field label={label} value={c[key]} onChange={(v) => setCore((d) => { d.config[key] = v; })} maxLength={key === "year" ? 10 : key === "approach" || key === "researchType" ? 100 : 300} {...extra} />
  );
  return (
    <>
      <PageHeader title="Configuración" description="Datos generales de la investigación. Se guardan automáticamente." />
      <div className="card grid gap-4 md:grid-cols-2">
        {f("title", "Título", { className: "md:col-span-2" })}
        {f("institution", "Institución")}
        {f("faculty", "Facultad")}
        {f("school", "Escuela")}
        {f("author", "Autor/a")}
        {f("year", "Año")}
        {f("approach", "Enfoque", { options: ["Cuantitativo", "Cualitativo", "Mixto"] })}
        {f("researchType", "Tipo de investigación", { options: ["Básica", "Aplicada", "Tecnológica"] })}
        {f("researchDesign", "Diseño de investigación")}
        {f("population", "Población", { area: true })}
        {f("sample", "Muestra", { area: true })}
        {f("unitOfAnalysis", "Unidad de análisis", { className: "md:col-span-2" })}
        {f("generalObjective", "Objetivo general", { area: true, className: "md:col-span-2" })}
        <div className="md:col-span-2">
          <TextList label="Objetivos específicos" addLabel="Agregar objetivo" items={c.specificObjectives} onChange={(v) => setCore((d) => { d.config.specificObjectives = v; })} />
        </div>
      </div>
    </>
  );
}
