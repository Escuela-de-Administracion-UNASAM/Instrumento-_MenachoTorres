"use client";

import { Download, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useProject } from "@/components/ProjectStore";
import { download } from "@/lib/download";
import { MATRIX_TITLE, operationalMatrix } from "@/lib/matrix";

const FORMATS = [["docx", "Word"], ["xlsx", "Excel"], ["pdf", "PDF"]] as const;
const ITEMS = 5;

export function OperationalMatrix() {
  const { project, flush } = useProject();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const m = operationalMatrix(project.core.variables, project.questions);
  const run = async (format: string) => {
    setBusy(format); setError("");
    try {
      if (!(await flush())) throw new Error("No se pudo guardar el proyecto antes de descargar.");
      await download(`/api/projects/${project.id}/export?format=${format}&doc=operacionalizacion`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(""); }
  };
  return (
    <section id="matriz" aria-labelledby="matriz-titulo" className="mt-12 scroll-mt-4 border-t border-slate-200 pt-8">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="matriz-titulo" className="font-semibold">{MATRIX_TITLE}</h2>
          <p className="text-sm text-slate-600">Se llena sola con lo que escribes arriba. Los números de ítem salen de tus preguntas.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {FORMATS.map(([id, name]) => (
            <button key={id} className="btn-ghost" disabled={!!busy} onClick={() => run(id)}>
              {busy === id ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} {name}
            </button>
          ))}
        </div>
      </div>
      {error && <p className="alert-error mb-3" role="alert">{error}</p>}
      <div className="overflow-x-auto rounded-xl border border-slate-300" tabIndex={0} role="region" aria-label="Tabla de la matriz">
        <table className="w-full min-w-[52rem] table-fixed border-collapse text-sm">
          <colgroup>{m.widths.map((w, i) => <col key={i} style={{ width: `${(w * 100) / m.widths.reduce((a, b) => a + b, 0)}%` }} />)}</colgroup>
          <thead className="bg-olive-100 text-left text-xs uppercase tracking-wide text-olive-900">
            <tr>{m.head.map((h) => <th key={h} scope="col" className="border-r border-slate-300 px-2 py-2 align-bottom last:border-r-0">{h}</th>)}</tr>
          </thead>
          <tbody>
            {m.rows.map((r, y) => (
              <tr key={y}>
                {r.map((cell, x) => m.spans[y][x] > 0 && (
                  <td key={x} rowSpan={m.spans[y][x]} className={`border-t border-r border-slate-300 px-2 py-2 align-top break-words hyphens-auto ${x === 0 ? "font-semibold" : ""} ${x === m.head.length - 1 ? "border-r-0" : ""}`}>
                    {cell || (x === ITEMS
                      ? <Link className="text-xs text-violet-700 underline" href={`/proyectos/${project.id}/preguntas`}>Sin preguntas</Link>
                      : <span className="text-xs text-slate-400">Por completar</span>)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
