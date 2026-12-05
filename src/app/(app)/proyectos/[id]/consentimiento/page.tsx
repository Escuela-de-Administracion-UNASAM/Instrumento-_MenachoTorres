"use client";

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, Plus, RotateCcw, Scale, Trash2 } from "lucide-react";
import { useState } from "react";
import { useProject } from "@/components/ProjectStore";
import { SurveyView } from "@/components/Survey";
import { Field, Modal, PageHeader, Tabs } from "@/components/ui";
import { defaultConsent } from "@/lib/defaults";
import { uid } from "@/lib/ids";
import { toSnapshot } from "@/lib/trace";
import type { Consent } from "@/lib/types";

const PARTS = [
  ["responsable", "Responsable", "La persona que responde debe saber a quién acudir."],
  ["privacidad", "Privacidad", "Decide si pedirás algún identificador. Nunca se pide nombre ni documento."],
  ["texto", "Texto", "Abre cada apartado para leerlo y adaptarlo a tu estudio."],
  ["aceptacion", "Aceptación", "Lo último que ve antes de comenzar. Sin marcar la casilla no puede responder."],
] as const;

export default function Consentimiento() {
  const { project, setCore } = useProject();
  const c = project.core.consent;
  const set = (fn: (x: Consent) => void) => setCore((d) => fn(d.consent));
  const swap = (i: number, j: number) => set((x) => { [x.sections[i], x.sections[j]] = [x.sections[j], x.sections[i]]; });
  const [index, setIndex] = useState(0);
  const [openId, setOpenId] = useState("");
  const [legal, setLegal] = useState(false);
  const [id, name, help] = PARTS[index];
  const missing: Partial<Record<string, boolean>> = { responsable: !c.responsible.trim() || !c.contact.trim(), aceptacion: !c.checkboxLabel.trim() };
  return (
    <>
      <PageHeader title="Consentimiento y privacidad">
        <button className="btn-text" onClick={() => { if (confirm("¿Reemplazar el texto por la plantilla original?")) setCore((d) => { d.consent = defaultConsent(); }); }}><RotateCcw className="size-4" /> Restaurar plantilla</button>
      </PageHeader>
      <p className="mb-5 flex flex-wrap items-center gap-x-2 text-sm text-slate-600">
        <Scale aria-hidden className="size-4 text-amber-700" /> <span>El texto es <strong>orientativo, no es asesoría legal</strong>.</span>
        <button className="btn-text" onClick={() => setLegal(true)}>Qué debes revisar</button>
      </p>
      {legal && (
        <Modal title="Antes de usar este texto" onClose={() => setLegal(false)}>
          <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
            <li>Revísalo frente a la <strong>Ley N.º 29733</strong> y su reglamento (<strong>D.S. N.º 016-2024-JUS</strong>) en la fuente oficial.</li>
            <li>Consúltalo con tu universidad o comité de ética.</li>
            <li>Con menores de edad o datos sensibles hay condiciones adicionales.</li>
            <li>No prometas anonimato absoluto: el alojamiento puede registrar datos técnicos.</li>
          </ul>
        </Modal>
      )}
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="min-w-0">
          <Tabs label="Partes del consentimiento" value={id} onChange={(v) => setIndex(PARTS.findIndex((p) => p[0] === v))}
            tabs={PARTS.map(([key, label]) => ({ id: key, label, done: key in missing && !missing[key], pending: missing[key] }))} />
          <section key={id} role="tabpanel" aria-label={name} className="animate-slide">
            <p className="mb-5 text-sm text-slate-600">{help}</p>
            {id === "responsable" && (
              <div className="space-y-5">
                <Field required label="Responsable" value={c.responsible} onChange={(v) => set((x) => { x.responsible = v; })} />
                <Field required label="Contacto (correo o teléfono)" value={c.contact} onChange={(v) => set((x) => { x.contact = v; })} />
              </div>
            )}
            {id === "privacidad" && (
              <div className="space-y-6">
                <div role="radiogroup" aria-label="Tipo de participación" className="divide-y divide-slate-200 border-y border-slate-200">
                  {([[true, "Anónima", "Sin identificador. Se guarda la fecha sin hora."], [false, "Con código de participante", "Código opcional. Actualiza el texto de confidencialidad."]] as const).map(([value, title, desc]) => (
                    <label key={title} className="flex cursor-pointer items-start gap-3 py-4 hover:bg-slate-50">
                      <input type="radio" name="anonimato" className="mt-1 size-4 accent-olive-600" checked={c.anonymous === value} onChange={() => set((x) => { x.anonymous = value; })} />
                      <span><span className="block font-semibold">{title}</span><span className="text-sm text-slate-600">{desc}</span></span>
                    </label>
                  ))}
                </div>
                <Field label="Aviso de privacidad y control de acceso" area value={c.privacyNotice} onChange={(v) => set((x) => { x.privacyNotice = v; })} />
              </div>
            )}
            {id === "texto" && (
              <>
                <Field label="Título del documento" value={c.title} onChange={(v) => set((x) => { x.title = v; })} />
                <ol className="mt-5 border-y border-slate-300">
                  {c.sections.map((s, i) => {
                    const open = openId === s.id;
                    return (
                      <li key={s.id} className={`border-t border-slate-200 first:border-t-0 ${open ? "bg-slate-50" : ""}`}>
                        <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? "" : s.id)} className="flex w-full cursor-pointer items-center gap-3 px-2 py-3 text-left">
                          <span className="w-7 shrink-0 text-right text-lg font-light tabular-nums text-slate-400">{i + 1}</span>
                          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{s.heading || "Sin título"}</span>{!open && <span className="block truncate text-xs text-slate-500">{s.body || "Sin texto"}</span>}</span>
                          <ChevronDown aria-hidden className={`size-4 shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
                        </button>
                        {open && (
                          <div className="animate-fade space-y-3 pb-3 pl-12 pr-3">
                            <Field label="Nombre del apartado" value={s.heading} onChange={(v) => set((x) => { x.sections[i].heading = v; })} />
                            <textarea className="input min-h-32 leading-relaxed" maxLength={4000} aria-label={s.heading} value={s.body} onChange={(e) => set((x) => { x.sections[i].body = e.target.value; })} />
                            <div className="flex justify-end gap-1">
                              <button className="icon-btn" aria-label="Subir" title="Subir" disabled={!i} onClick={() => swap(i, i - 1)}><ArrowUp className="size-4" /></button>
                              <button className="icon-btn" aria-label="Bajar" title="Bajar" disabled={i === c.sections.length - 1} onClick={() => swap(i, i + 1)}><ArrowDown className="size-4" /></button>
                              <button className="icon-btn hover:bg-red-50 hover:text-red-700" aria-label="Eliminar apartado" title="Eliminar" onClick={() => { if (confirm("¿Eliminar el apartado?")) set((x) => { x.sections.splice(i, 1); }); }}><Trash2 className="size-4" /></button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
                <button className="btn-text mt-3" onClick={() => { const key = uid("c"); set((x) => { x.sections.push({ id: key, heading: "Nuevo apartado", body: "" }); }); setOpenId(key); }}><Plus className="size-4" /> Agregar apartado</button>
              </>
            )}
            {id === "aceptacion" && (
              <div className="space-y-5">
                <Field required label="Texto de la casilla de aceptación" area maxLength={600} value={c.checkboxLabel} onChange={(v) => set((x) => { x.checkboxLabel = v; })} />
                <Field label="Texto para quien no desea participar" area value={c.declineLabel} onChange={(v) => set((x) => { x.declineLabel = v; })} />
              </div>
            )}
            <div className="mt-6 flex items-center justify-between gap-3">
              <button className="btn-text" disabled={!index} onClick={() => setIndex(index - 1)}><ArrowLeft className="size-4" /> Anterior</button>
              {index < PARTS.length - 1 && <button className="btn-violet" onClick={() => setIndex(index + 1)}>Continuar <ArrowRight className="size-4" /></button>}
            </div>
          </section>
        </div>
        <section aria-label="Vista previa en vivo" className="min-w-0">
          <div className="xl:sticky xl:top-4">
            <h2 className="mb-2 font-semibold">Así lo leerá quien responde</h2>
            <div className="max-h-[75vh] overflow-y-auto rounded-3xl border border-slate-200 bg-slate-100 p-3">
              <div inert className="[zoom:0.7]"><SurveyView snapshot={toSnapshot(project)} /></div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
