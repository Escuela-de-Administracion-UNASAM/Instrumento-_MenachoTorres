"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowRight, CornerDownRight, Lightbulb } from "lucide-react";
import { useState } from "react";
import { Modal } from "./ui";
import { STEPS, TOOLS, fixFor, progress } from "@/lib/guide";
import { Toast, ToastLink } from "./Toast";
import type { Core, Question } from "@/lib/types";

type Props = { id: string; data: { core: Core; questions: Question[] } };
const useSlug = () => usePathname().split("/")[3] ?? "";

const href = (id: string, slug: string) => `/proyectos/${id}/${slug}`;

/** Lleva al primer dato pendiente de la pantalla. Devuelve false si no encontró ninguno. */
function goToPending() {
  const main = document.querySelector("main")!;
  const find = () =>
    [...main.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input[required], textarea[required], textarea[aria-label^='Texto del ítem'], input[aria-label^='Indicador'], textarea[aria-label^='Objetivos']")]
      .find((el) => !el.value.trim())
    ?? main.querySelector<HTMLElement>("[data-pendiente='dato']");
  const show = (el: HTMLElement) => { el.scrollIntoView({ block: "center", behavior: "smooth" }); el.focus({ preventScroll: true }); };
  const found = find();
  if (found) { show(found); return true; }
  const section = main.querySelector<HTMLElement>("[data-pendiente='seccion']");
  if (!section) return false;
  section.click();
  setTimeout(() => { const el = find(); if (el) show(el); }, 100);
  return true;
}

/** Avisa en la esquina qué falta en este paso. */
export function MissingToast({ id, data }: Props) {
  const slug = useSlug();
  const step = STEPS.find((s) => s.slug === slug);
  if (!step) return null;
  const missing = step.missing?.(data) ?? [];
  const elsewhere = slug === "resultados" ? progress(data).next : undefined;
  if (elsewhere) return (
    <Toast key={slug} title={`Antes de publicar, completa «${elsewhere.label}»`}
      action={(close) => <Link className="btn-primary" onClick={close} href={href(id, elsewhere.slug)}>Completar {elsewhere.label} <ArrowRight className="size-4" /></Link>} />
  );
  if (!missing.length) return null;
  return (
    <Toast key={slug} title={`Te falta completar: ${step.label}`}
      action={(close) => <button type="button" className="btn-primary" onClick={() => { if (goToPending()) close(); }}>Completar ahora <ArrowRight className="size-4" /></button>}>
      <ul className="list-disc space-y-0.5 pl-4">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
    </Toast>
  );
}

/** Una frase por pantalla y un ejemplo a la vista. */
export function StepHelp({ fallback }: { fallback?: string }) {
  const parts = usePathname().split("/");
  const step = parts[1] === "proyectos" ? [...STEPS, ...TOOLS].find((s) => s.slug === parts[3]) : undefined;
  const text = step?.help ?? fallback;
  if (!text) return null;
  return (
    <div className="mt-1 flex max-w-prose flex-wrap items-center gap-x-2 text-sm text-slate-600">
      <p>{text}</p>
      {step?.example && <Example key={step.slug} slug={step.slug} text={step.example} />}
    </div>
  );
}

const TREE: [string, string, string, string][] = [
  ["Variable", "Lo que quieres medir", "Calidad del servicio", ""],
  ["Dimensión", "Una parte de la variable", "Capacidad de respuesta", "ml-6"],
  ["Indicador", "Algo concreto de esa parte", "Tiempo de atención", "ml-12"],
  ["Pregunta", "Lo que lee la persona", "«El personal atendió mis solicitudes en un tiempo razonable.»", "ml-18"],
];

/** El ejemplo se abre solo cuando se pide, para no ocupar la pantalla. */
function Example({ slug, text }: { slug: string; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn-text" onClick={() => setOpen(true)}><Lightbulb className="size-4" /> Ver ejemplo</button>
      {open && (
        <Modal title="Ejemplo" onClose={() => setOpen(false)}>
          {slug === "variables" ? (
            <ol className="space-y-3">
              {TREE.map(([level, meaning, example, indent], i) => (
                <li key={level} className={`flex gap-2 ${indent}`}>
                  {!!i && <CornerDownRight aria-hidden className="mt-0.5 size-4 shrink-0 text-slate-400" />}
                  <div><p className="text-xs text-slate-500"><span className="font-bold uppercase tracking-wide text-olive-700">{level}</span> · {meaning}</p><p className={i ? "text-sm font-medium text-slate-900" : "text-lg font-semibold text-slate-900"}>{example}</p></div>
                </li>
              ))}
            </ol>
          ) : <p className="text-base text-slate-800">{text}</p>}
          <div className="mt-6 text-right"><button type="button" className="btn-primary" onClick={() => setOpen(false)}>Entendido</button></div>
        </Modal>
      )}
    </>
  );
}

/** Barra fija al pie: la siguiente acción nunca se pierde de vista. */
export function StepFooter({ id, data }: Props) {
  const slug = useSlug();
  const index = STEPS.findIndex((s) => s.slug === slug);
  if (index < 0) return null;
  const prev = STEPS[index - 1], next = STEPS[index + 1];
  const missing = STEPS[index].missing?.(data).length ?? 0;
  return (
    <nav className="sticky bottom-0 z-20 -mx-4 mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:-mx-8 sm:px-8" aria-label="Navegación entre pasos">
      {prev ? <Link className="btn-ghost" href={href(id, prev.slug)}><ArrowLeft className="size-4" /> {prev.label}</Link> : <span />}
      {!!missing && <span className="text-sm font-medium text-amber-900">{missing === 1 ? "Falta 1 dato" : `Faltan ${missing} datos`}</span>}
      {next && <Link className={missing ? "btn-ghost" : "btn-primary"} href={href(id, next.slug)}>{missing ? "Seguir sin completar" : `Siguiente: ${next.label}`} <ArrowRight className="size-4" /></Link>}
    </nav>
  );
}

export function Problems({ id, problems }: { id: string; problems: string[] }) {
  if (!problems.length) return null;
  return (
    <Toast title="Antes de publicar, corrige lo siguiente">
      <ul className="list-disc space-y-1 pl-4">
        {problems.map((p) => <li key={p}>{p} <ToastLink href={`/proyectos/${id}/${fixFor(p).slug}`}>Ir a {fixFor(p).label}</ToastLink></li>)}
      </ul>
    </Toast>
  );
}
