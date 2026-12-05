"use client";

import { Plus, Trash2 } from "lucide-react";
import { uid } from "@/lib/ids";

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-600">{description}</p>}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

type FieldProps = { label: string; value: string; onChange: (v: string) => void; area?: boolean; options?: string[]; type?: string; className?: string; maxLength?: number };
export function Field({ label, value, onChange, area, options, type = "text", className, maxLength }: FieldProps) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="label">{label}</span>
      {area ? (
        <textarea className="input min-h-20" value={value} maxLength={maxLength ?? 2000} onChange={(e) => onChange(e.target.value)} />
      ) : options ? (
        <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
          {[...new Set([...options, value])].map((o) => <option key={o} value={o}>{o || "—"}</option>)}
        </select>
      ) : (
        <input className="input" type={type} value={value} maxLength={maxLength ?? 300} onChange={(e) => onChange(e.target.value)} />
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
      <button type="button" className="btn-ghost mt-2" onClick={() => onChange([...items, { id: uid("l"), text: "" }])}><Plus className="size-4" /> {addLabel}</button>
    </div>
  );
}
