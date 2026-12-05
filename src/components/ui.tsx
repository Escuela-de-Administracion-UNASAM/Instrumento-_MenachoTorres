"use client";

import { Check, ChevronDown, Plus, Trash2, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { uid } from "@/lib/ids";
import { StepHelp } from "./Guide";

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <StepHelp fallback={description} />
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

type FieldProps = { label: string; value: string; onChange: (v: string) => void; area?: boolean; options?: string[]; type?: string; className?: string; maxLength?: number; required?: boolean };
export function Field({ label, value, onChange, area, options, type = "text", className, maxLength, required }: FieldProps) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="label">{label}{required && <span className="text-red-700"> *</span>}</span>
      {area ? (
        <textarea className="input min-h-20" required={required} value={value} maxLength={maxLength ?? 2000} onChange={(e) => onChange(e.target.value)} />
      ) : options ? (
        <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
          {[...new Set([...options, value])].map((o) => <option key={o} value={o}>{o || "—"}</option>)}
        </select>
      ) : (
        <input className="input" required={required} type={type} value={value} maxLength={maxLength ?? 300} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" className="size-4 accent-olive-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function TextList({ label, items, onChange, addLabel = "Agregar" }: { label: string; items: { id: string; text: string }[]; onChange: (v: { id: string; text: string }[]) => void; addLabel?: string }) {
  return (
    <div>
      <span className="label">{label}</span>
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={it.id} className="flex gap-2">
            <span className="w-6 pt-2 text-right text-sm text-slate-400">{i + 1}.</span>
            <textarea className="input" rows={1} aria-label={`${label} ${i + 1}`} value={it.text} onChange={(e) => onChange(items.map((x) => (x.id === it.id ? { ...x, text: e.target.value } : x)))} />
            <button type="button" className="icon-btn" aria-label="Eliminar" onClick={() => onChange(items.filter((x) => x.id !== it.id))}><Trash2 className="size-4" /></button>
          </div>
        ))}
      </div>
      <button type="button" className="btn-ghost mt-2" data-pendiente={items.length ? undefined : "dato"} onClick={() => onChange([...items, { id: uid("l"), text: "" }])}><Plus className="size-4" /> {addLabel}</button>
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current!.open) ref.current!.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="m-auto max-h-[85vh] w-[min(34rem,calc(100vw-2rem))] rounded-2xl bg-white p-0 text-inherit shadow-2xl backdrop:bg-slate-900/40">
      <div className="p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" className="icon-btn -mr-2 -mt-1" aria-label="Cerrar" onClick={onClose}><X className="size-5" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export type Tab = { id: string; label: string; hint?: string; done?: boolean; progress?: number; pending?: boolean };
/** Pestañas subrayadas: la línea inferior muestra la selección o el avance de cada parte. */
export function Tabs({ label, tabs, value, onChange, children }: { label: string; tabs: Tab[]; value: string; onChange: (id: string) => void; children?: React.ReactNode }) {
  const move = (e: React.KeyboardEvent<HTMLButtonElement>, i: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = (i + step + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    (e.currentTarget.parentElement!.children[next] as HTMLElement).focus();
  };
  return (
    <div className="mb-6 flex items-end gap-3 border-b border-slate-200">
      <div role="tablist" aria-label={label} className="-mb-px flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]">
        {tabs.map((t, i) => {
          const on = t.id === value;
          return (
            <button key={t.id} type="button" role="tab" aria-selected={on} tabIndex={on ? 0 : -1} data-pendiente={t.pending && !on ? "seccion" : undefined}
              onClick={() => onChange(t.id)} onKeyDown={(e) => move(e, i)}
              className={`relative flex shrink-0 grow cursor-pointer flex-col items-start px-3 pb-3 pt-1 text-left transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet-500 sm:grow-0 sm:pr-4 ${on ? "text-slate-900" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}>
              <span className="flex items-center gap-1.5 text-sm font-semibold">{t.label}{t.done && <Check aria-label="completo" className="size-4 text-olive-600" strokeWidth={3} />}</span>
              {t.hint && <span className="text-xs">{t.hint}</span>}
              <span aria-hidden className={`absolute inset-x-0 bottom-0 h-[3px] ${t.progress === undefined ? (on ? "bg-olive-600" : "") : on ? "bg-slate-300" : "bg-slate-200"}`}>
                {t.progress !== undefined && <span className={`block h-full transition-all duration-500 ${on ? "bg-olive-700" : "bg-olive-500/60"}`} style={{ width: `${t.progress * 100}%` }} />}
              </span>
            </button>
          );
        })}
      </div>
      {children && <div className="shrink-0 pb-2">{children}</div>}
    </div>
  );
}

/** Fila numerada que se abre para editar; se separa de las demás con una línea fina. */
export function Row({ n, title, empty, meta, open, onToggle, children }: { n: number; title: string; empty: string; meta?: React.ReactNode; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <li className={`border-t border-slate-200 first:border-t-0 ${open ? "bg-slate-50" : ""}`}>
      <button type="button" aria-expanded={open} onClick={onToggle} className="flex w-full cursor-pointer items-start gap-3 py-3 pr-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet-500">
        <span className={`w-10 shrink-0 text-right text-xl font-light tabular-nums leading-7 ${open ? "text-olive-700" : "text-slate-400"}`}>{String(n).padStart(2, "0")}</span>
        <span className="min-w-0 flex-1 pl-1">
          <span className={`block break-words pt-0.5 font-medium leading-6 ${title.trim() ? "" : "italic text-slate-400"}`}>{title.trim() || empty}</span>
          {meta && <span className="flex flex-wrap gap-x-4 text-xs text-slate-500">{meta}</span>}
        </span>
        <ChevronDown aria-hidden className={`mt-1.5 size-4 shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="animate-fade space-y-4 pb-4 pl-4 pr-4 sm:pl-14">{children}</div>}
    </li>
  );
}
