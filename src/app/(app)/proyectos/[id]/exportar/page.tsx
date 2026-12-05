"use client";

import { Code2, FileSpreadsheet, FileText, Loader2, Sheet, Type } from "lucide-react";
import { useState } from "react";
import { useProject } from "@/components/ProjectStore";
import { PageHeader } from "@/components/ui";
import { download } from "@/lib/download";

const FORMATS = [
  ["pdf", "PDF", "Portada, objetivo, consentimiento, instrucciones, preguntas y escalas.", FileText],
  ["docx", "Word", "El mismo contenido en un documento editable.", Type],
  ["xlsx", "Excel", "Cada pregunta con variable, dimensión, indicador y escala.", FileSpreadsheet],
  ["csv", "CSV", "Tabla de preguntas para otras herramientas.", Sheet],
  ["html", "HTML autónomo", "Cuestionario en un solo archivo. No envía respuestas al servidor.", Code2],
] as const;

export default function Exportar() {
  const { project, flush } = useProject();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const run = async (format: string) => {
    setBusy(format); setError("");
    try {
      if (!(await flush())) throw new Error("No se pudo guardar el proyecto antes de exportar.");
      await download(`/api/projects/${project.id}/export?format=${format}&doc=survey`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(""); }
  };
  return (
    <>
      <PageHeader title="Exportar" description="Descarga el cuestionario. Las respuestas se descargan desde «Publicación y resultados»." />
      {!project.questions.length && <p className="alert-warn mb-4">El proyecto aún no tiene preguntas.</p>}
      {project.questions.some((q) => !q.reviewed) && <p className="alert-warn mb-4">Hay ítems generados por IA pendientes de revisión; se marcarán así en los archivos.</p>}
      <p className="alert-info mb-4">El HTML autónomo sirve para mostrar o imprimir el cuestionario: <strong>no envía ni guarda respuestas en el servidor</strong>. Para recoger respuestas usa el enlace público.</p>
      {error && <p className="alert-error mb-4" role="alert">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {FORMATS.map(([id, name, desc, Icon]) => (
          <button key={id} disabled={!!busy} onClick={() => run(id)} className="card flex cursor-pointer items-start gap-4 text-left transition hover:-translate-y-0.5 hover:border-violet-300 disabled:opacity-60">
            <span className="rounded-xl bg-olive-100 p-3 text-olive-700">{busy === id ? <Loader2 className="animate-spin" /> : <Icon />}</span>
            <span><span className="block font-semibold">Descargar {name}</span><span className="text-sm text-slate-600">{desc}</span></span>
          </button>
        ))}
      </div>
    </>
  );
}
