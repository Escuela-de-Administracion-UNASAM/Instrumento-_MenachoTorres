"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BadgeCheck, Check, ClipboardList, Download, FileText, GraduationCap, LayoutDashboard,
  LogOut, Menu, X,
} from "lucide-react";
import { logoutAction } from "@/app/actions";
import { STEPS, TOOLS } from "@/lib/guide";
import { ReportSteps, type StepStatus } from "./NavStatus";

const TOOL_ICONS: Record<string, React.ElementType> = { validacion: BadgeCheck, instrumentos: ClipboardList, exportar: Download };

export function Shell({ userName, children }: { userName: string; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const match = path.match(/^\/proyectos\/([^/]+)\/([^/]+)/);
  const [status, setStatus] = useState<StepStatus>({ id: "", done: "" });
  const done = new Set(status.id === match?.[1] ? status.done.split(",") : []);
  const required = STEPS.filter((s) => s.missing);
  const item = (href: string, label: string, Icon: React.ElementType | number, complete = false) => (
    <Link
      key={href} href={href} onClick={() => setOpen(false)} aria-current={path === href ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl px-3 py-1.5 text-sm transition ${path === href ? "bg-olive-600 text-white shadow-sm" : "text-slate-700 hover:bg-olive-100"}`}
    >
      {complete
        ? <span aria-hidden className={`flex size-5 shrink-0 items-center justify-center rounded-full ${path === href ? "bg-white text-olive-700" : "bg-olive-600 text-white"}`}><Check className="size-3.5" strokeWidth={3} /></span>
        : typeof Icon === "number"
        ? <span className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${path === href ? "bg-white text-olive-700" : "bg-olive-100 text-olive-700"}`}>{Icon}</span>
        : <Icon className="size-4 shrink-0" />} {label}{complete && <span className="sr-only">, completo</span>}
    </Link>
  );
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <header className="flex items-center justify-between border-b border-black/5 bg-white px-4 py-3 lg:hidden">
        <span className="font-bold">INSTRUMENTO DE TESIS</span>
        <button className="icon-btn" onClick={() => setOpen(!open)} aria-label="Abrir menú" aria-expanded={open}>{open ? <X /> : <Menu />}</button>
      </header>
      <aside className={`${open ? "block" : "hidden"} w-full shrink-0 border-r border-black/5 bg-white lg:block lg:w-68`}>
        <div className="flex flex-col gap-1 p-4 lg:sticky lg:top-0 lg:h-[calc(100dvh-var(--footer-h))] lg:overflow-y-auto">
        <Link href="/panel" className="mb-2 hidden items-center gap-3 lg:flex">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-olive-600 text-white"><GraduationCap className="size-5" /></span>
          <span className="text-sm font-bold">INSTRUMENTO DE TESIS</span>
        </Link>
        {item("/panel", "Mis proyectos", LayoutDashboard)}
        {match && match[1] !== "nuevo" && (
          <>
            <p className="label mt-2 flex items-center gap-2"><FileText className="size-3" /> Tu encuesta, paso a paso</p>
            {STEPS.map((s, i) => item(`/proyectos/${match[1]}/${s.slug}`, s.label, i + 1, done.has(s.slug)))}
            {status.id === match[1] && <p className="px-3 pt-1 text-xs text-slate-500">{required.filter((s) => done.has(s.slug)).length} de {required.length} pasos obligatorios completos</p>}
            <p className="label mt-2">Herramientas</p>
            {TOOLS.map((s) => item(`/proyectos/${match[1]}/${s.slug}`, s.label, TOOL_ICONS[s.slug]))}
          </>
        )}
        <div className="mt-auto border-t border-black/5 pt-2">
          <p className="truncate px-3 text-xs text-slate-500">{userName}</p>
          <form action={logoutAction}>
            <button className="btn mt-1 w-full justify-start px-3 text-slate-700 hover:bg-olive-100"><LogOut className="size-4" /> Cerrar sesión</button>
          </form>
        </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-3 sm:p-6 lg:p-8"><div className="sheet mx-auto max-w-6xl"><ReportSteps.Provider value={setStatus}>{children}</ReportSteps.Provider></div></main>
    </div>
  );
}
