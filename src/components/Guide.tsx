"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, CircleDashed, HelpCircle } from "lucide-react";
import { STEPS, TOOLS, fixFor, progress } from "@/lib/guide";
import type { Core, Question } from "@/lib/types";

type Props = { id: string; data: { core: Core; questions: Question[] } };
const useSlug = () => usePathname().split("/")[3] ?? "";

export function ProgressBar({ id, data }: Props) {
  const { total, done, next } = progress(data);
  const slug = useSlug();
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
      <div className="min-w-40 flex-1">
        <div className="h-2 overflow-hidden rounded-full bg-white/25" role="progressbar" aria-label="Avance para publicar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
          <div className="h-full rounded-full bg-white transition-all" style={{ width: `${(done * 100) / total}%` }} />
        </div>
        <p className="mt-1 text-xs">{next ? `${done} de ${total} pasos obligatorios completos` : "Todo lo obligatorio está completo"}</p>
      </div>
      {next
        ? next.slug !== slug && <Link className="btn bg-white text-olive-900" href={`/proyectos/${id}/${next.slug}`}>Completar: {next.label} <ArrowRight className="size-4" /></Link>
        : slug !== "resultados" && <Link className="btn bg-white text-olive-900" href={`/proyectos/${id}/resultados`}>Ir a publicar <ArrowRight className="size-4" /></Link>}
    </div>
  );
}

export function StepIntro({ data }: Pick<Props, "data">) {
  const slug = useSlug();
  const index = STEPS.findIndex((s) => s.slug === slug);
  const step = STEPS[index] ?? TOOLS.find((s) => s.slug === slug);
  if (!step) return null;
  const missing = step.missing?.(data);
  return (
    <section className="mb-5 rounded-2xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-950" aria-label="Ayuda de este paso">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-violet-700">
        <HelpCircle className="size-4" /> {index >= 0 ? `Paso ${index + 1} de ${STEPS.length}` : "Herramienta opcional"}
      </p>
      <p className="mt-1">{step.help}</p>
      {step.example && <p className="mt-1 text-violet-800"><strong>Ejemplo:</strong> {step.example}</p>}
      {missing && (missing.length
        ? <p className="mt-2 flex items-start gap-2 text-amber-900"><CircleDashed className="mt-0.5 size-4 shrink-0" /> <span>Para completar este paso falta: {missing.join(", ")}.</span></p>
        : <p className="mt-2 flex items-center gap-2 font-medium text-green-800"><CheckCircle2 className="size-4" /> Paso completo</p>)}
    </section>
  );
}

export function StepFooter({ id }: Pick<Props, "id">) {
  const slug = useSlug();
  const index = STEPS.findIndex((s) => s.slug === slug);
  if (index < 0) return null;
  const prev = STEPS[index - 1], next = STEPS[index + 1];
  return (
    <nav className="mt-8 flex flex-wrap justify-between gap-3 border-t border-black/5 pt-4" aria-label="Navegación entre pasos">
      {prev ? <Link className="btn-ghost" href={`/proyectos/${id}/${prev.slug}`}><ArrowLeft className="size-4" /> {prev.label}</Link> : <span />}
      {next && <Link className="btn-primary" href={`/proyectos/${id}/${next.slug}`}>Siguiente: {next.label} <ArrowRight className="size-4" /></Link>}
    </nav>
  );
}

export function Problems({ id, problems }: { id: string; problems: string[] }) {
  if (!problems.length) return null;
  return (
    <div className="alert-warn">
      <p className="font-semibold">Antes de publicar, corrige lo siguiente:</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {problems.map((p) => <li key={p}>{p} <Link className="font-semibold underline" href={`/proyectos/${id}/${fixFor(p).slug}`}>Ir a {fixFor(p).label}</Link></li>)}
      </ul>
    </div>
  );
}
