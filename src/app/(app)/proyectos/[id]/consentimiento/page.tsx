"use client";

import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useProject } from "@/components/ProjectStore";
import { Field, PageHeader, Toggle } from "@/components/ui";
import { defaultConsent } from "@/lib/defaults";
import { uid } from "@/lib/ids";
import type { Consent } from "@/lib/types";

export default function Consentimiento() {
  const { project, setCore } = useProject();
  const c = project.core.consent;
  const set = (fn: (x: Consent) => void) => setCore((d) => fn(d.consent));
  const swap = (i: number, j: number) => set((x) => { [x.sections[i], x.sections[j]] = [x.sections[j], x.sections[i]]; });
  return (
    <>
      <PageHeader title="Consentimiento y privacidad" description="Todo el texto es editable. La casilla de aceptación es obligatoria para responder.">
        <button className="btn-ghost" onClick={() => { if (confirm("¿Reemplazar el texto por la plantilla original?")) setCore((d) => { d.consent = defaultConsent(); }); }}><RotateCcw className="size-4" /> Restaurar plantilla</button>
      </PageHeader>
      <div className="alert-warn mb-4 space-y-1">
        <p>La plantilla es orientativa y no es asesoría legal. Revísala frente a la <strong>Ley N.º 29733</strong> y su reglamento (<strong>D.S. N.º 016-2024-JUS</strong>) en la fuente oficial, y con tu universidad o comité de ética.</p>
        <p>Si participan menores de edad o se tratan datos sensibles, se requieren condiciones adicionales. No prometas anonimato absoluto: el alojamiento puede registrar datos técnicos.</p>
      </div>
      <section className="card mb-4 space-y-3">
        <Field label="Título" value={c.title} onChange={(v) => set((x) => { x.title = v; })} />
        <Toggle label="Modo anónimo (no se pide ningún identificador y se guarda solo la fecha, sin hora)" checked={c.anonymous} onChange={(v) => set((x) => { x.anonymous = v; })} />
        {!c.anonymous && <p className="alert-info">Se ofrecerá un campo opcional de código de participante. Nunca se pide nombre ni documento. Actualiza el texto de confidencialidad.</p>}
      </section>
      <div className="space-y-3">
        {c.sections.map((s, i) => (
          <section key={s.id} className="card space-y-2">
            <div className="flex items-end gap-1">
              <Field className="flex-1" label="Apartado" value={s.heading} onChange={(v) => set((x) => { x.sections[i].heading = v; })} />
              <button className="icon-btn" aria-label="Subir" disabled={!i} onClick={() => swap(i, i - 1)}><ArrowUp className="size-4" /></button>
              <button className="icon-btn" aria-label="Bajar" disabled={i === c.sections.length - 1} onClick={() => swap(i, i + 1)}><ArrowDown className="size-4" /></button>
              <button className="icon-btn" aria-label="Eliminar apartado" onClick={() => { if (confirm("¿Eliminar el apartado?")) set((x) => { x.sections.splice(i, 1); }); }}><Trash2 className="size-4" /></button>
            </div>
            <textarea className="input min-h-20" maxLength={4000} aria-label={s.heading} value={s.body} onChange={(e) => set((x) => { x.sections[i].body = e.target.value; })} />
          </section>
        ))}
        <button className="btn-ghost" onClick={() => set((x) => { x.sections.push({ id: uid("c"), heading: "Nuevo apartado", body: "" }); })}><Plus className="size-4" /> Apartado</button>
      </div>
      <section className="card mt-4 grid gap-3 md:grid-cols-2">
        <Field label="Responsable" value={c.responsible} onChange={(v) => set((x) => { x.responsible = v; })} />
        <Field label="Contacto" value={c.contact} onChange={(v) => set((x) => { x.contact = v; })} />
        <Field className="md:col-span-2" label="Aviso de privacidad y control de acceso" area value={c.privacyNotice} onChange={(v) => set((x) => { x.privacyNotice = v; })} />
        <Field className="md:col-span-2" label="Texto de la casilla de aceptación (obligatoria)" maxLength={600} value={c.checkboxLabel} onChange={(v) => set((x) => { x.checkboxLabel = v; })} />
        <Field className="md:col-span-2" label="Texto para quien no desea participar" value={c.declineLabel} onChange={(v) => set((x) => { x.declineLabel = v; })} />
      </section>
    </>
  );
}
