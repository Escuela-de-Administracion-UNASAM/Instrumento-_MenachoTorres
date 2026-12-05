"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BadgeCheck, BarChart3, ClipboardList, Download, Eye, FileText, GraduationCap, LayoutDashboard, ListChecks,
  LogOut, Menu, Palette, PlusCircle, Settings2, ShieldCheck, SlidersHorizontal, Variable, X,
} from "lucide-react";
import { logoutAction } from "@/app/actions";

export const PROJECT_NAV = [
  ["configuracion", "Configuración", Settings2],
  ["variables", "Variables", Variable],
  ["preguntas", "Preguntas", ListChecks],
  ["escalas", "Escalas", SlidersHorizontal],
  ["diseno", "Diseño", Palette],
  ["consentimiento", "Consentimiento", ShieldCheck],
  ["vista-previa", "Vista previa", Eye],
  ["instrumentos", "Otros instrumentos", ClipboardList],
  ["validacion", "Juicio de expertos", BadgeCheck],
  ["exportar", "Exportar", Download],
  ["resultados", "Publicación y resultados", BarChart3],
] as const;

export function Shell({ userName, children }: { userName: string; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const match = path.match(/^\/proyectos\/([^/]+)\/([^/]+)/);
  const item = (href: string, label: string, Icon: React.ElementType) => (
    <Link
      key={href} href={href} onClick={() => setOpen(false)}
      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${path === href ? "bg-olive-600 text-white shadow-sm" : "text-slate-700 hover:bg-olive-100"}`}
    >
      <Icon className="size-4 shrink-0" /> {label}
    </Link>
  );
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <header className="flex items-center justify-between border-b border-black/5 bg-white px-4 py-3 lg:hidden">
        <span className="font-bold">INSTRUMENTO DE TESIS</span>
        <button className="icon-btn" onClick={() => setOpen(!open)} aria-label="Abrir menú" aria-expanded={open}>{open ? <X /> : <Menu />}</button>
      </header>
      <aside className={`${open ? "flex" : "hidden"} w-full shrink-0 flex-col gap-1 border-r border-black/5 bg-white p-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-68 lg:overflow-y-auto`}>
        <Link href="/panel" className="mb-4 hidden items-start gap-3 lg:flex">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-olive-600 text-white"><GraduationCap className="size-5" /></span>
          <span>
            <span className="block text-sm font-bold">INSTRUMENTO DE TESIS</span>
            <span className="block text-[11px] leading-tight text-slate-500">Herramienta digital inteligente para la creación y validación de instrumentos científicos</span>
          </span>
        </Link>
        {item("/panel", "Panel", LayoutDashboard)}
        {item("/proyectos/nuevo", "Nuevo proyecto", PlusCircle)}
        {match && match[1] !== "nuevo" && (
          <>
            <p className="label mt-4 flex items-center gap-2"><FileText className="size-3" /> Proyecto abierto</p>
            {PROJECT_NAV.map(([slug, label, Icon]) => item(`/proyectos/${match[1]}/${slug}`, label, Icon))}
          </>
        )}
        <div className="mt-auto border-t border-black/5 pt-3">
          <p className="truncate px-3 text-xs text-slate-500">{userName}</p>
          <form action={logoutAction}>
            <button className="btn mt-1 w-full justify-start px-3 text-slate-700 hover:bg-olive-100"><LogOut className="size-4" /> Cerrar sesión</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8"><div className="mx-auto max-w-5xl">{children}</div></main>
    </div>
  );
}
