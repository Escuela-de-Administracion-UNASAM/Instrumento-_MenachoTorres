"use client";

/* eslint-disable @next/next/no-img-element */
import { Check, ShieldCheck } from "lucide-react";
import { useState } from "react";
import type { Design, Scale, Snapshot } from "@/lib/types";

export function OptionPicker({ scale, name, value, onChange, layout }: { scale: Scale; name: string; value: number | undefined; onChange: (v: number) => void; layout: Design["layout"] }) {
  const visual = layout === "visual";
  const container = layout === "tarjetas" ? "grid gap-2" : "grid grid-cols-1 gap-2 @md:flex @md:items-stretch";
  return (
    <div className="@container"><div className={container}>
      {scale.options.map((o) => {
        const on = value === o.value;
        return (
          <label key={o.id} className={`relative flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 text-sm transition has-focus-visible:ring-2 has-focus-visible:ring-violet-500 ${layout !== "tarjetas" ? "@md:min-w-0 @md:flex-1 @md:flex-col @md:justify-start @md:px-1.5 @md:text-center @md:text-xs @xl:px-3 @xl:text-sm" : ""} ${on ? "border-violet-600 bg-violet-50 shadow-sm" : "border-black/10 bg-white hover:border-olive-500"}`}>
            <input type="radio" className="sr-only" name={name} checked={on} onChange={() => onChange(o.value)} />
            {o.image ? <img src={o.image} alt="" style={{ width: visual ? scale.imageSize * 1.25 : scale.imageSize, maxWidth: "100%" }} className="rounded-lg object-contain" />
              : o.emoji ? <span aria-hidden className={visual ? "text-5xl" : "text-3xl"}>{o.emoji}</span>
              : <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${visual ? "size-12 text-lg" : "size-8"} ${on ? "bg-violet-600 text-white" : "bg-olive-100"}`}>{o.value}</span>}
            <span className="max-w-full break-words leading-tight hyphens-auto">{o.label}</span>
            {on && <Check className="absolute right-1 top-1 size-4 text-violet-700" />}
          </label>
        );
      })}
    </div></div>
  );
}

interface Props {
  snapshot: Snapshot;
  /** Sin estas funciones el componente actúa como vista previa y no guarda nada. */
  onStart?: (participantCode: string) => Promise<void>;
  onSubmit?: (answers: Record<string, number>) => Promise<void>;
  draftKey?: string;
  initialStarted?: boolean;
}

export function SurveyView({ snapshot, onStart, onSubmit, draftKey, initialStarted = false }: Props) {
  const { design, consent, questions, scales } = snapshot;
  const [step, setStep] = useState<"consent" | "form" | "done">(initialStarted ? "form" : "consent");
  const [accepted, setAccepted] = useState(false);
  const [code, setCode] = useState("");
  const [answers, setAnswers] = useState<Record<string, number>>(() => {
    if (!draftKey || typeof window === "undefined") return {};
    try { return JSON.parse(localStorage.getItem(draftKey) ?? "{}"); } catch { return {}; }
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState<string[]>([]);

  const answer = (qid: string, v: number) => {
    const next = { ...answers, [qid]: v };
    setAnswers(next);
    setMissing((m) => m.filter((x) => x !== qid));
    if (draftKey) localStorage.setItem(draftKey, JSON.stringify(next));
  };
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const start = () => run(async () => { await onStart?.(code.trim()); setStep("form"); window.scrollTo(0, 0); });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const pending = questions.filter((q) => q.required && answers[q.id] === undefined).map((q) => q.id);
    setMissing(pending);
    if (pending.length) {
      setError(`Faltan ${pending.length} pregunta(s) obligatoria(s).`);
      document.getElementById(`q-${pending[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    void run(async () => {
      await onSubmit?.(answers);
      if (draftKey) localStorage.removeItem(draftKey);
      setStep("done");
      window.scrollTo(0, 0);
    });
  };
  const done = questions.filter((q) => answers[q.id] !== undefined).length;
  const percent = questions.length ? Math.round((done * 100) / questions.length) : 0;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <header className="card text-center">
        {snapshot.isDemo && <p className="badge mb-2 bg-violet-100 text-violet-800">Demostración con datos ficticios</p>}
        <h1 className="text-xl font-bold">{snapshot.title}</h1>
        <p className="text-sm text-slate-500">{[snapshot.institution, snapshot.author].filter(Boolean).join(" · ")}</p>
      </header>
      {step === "consent" && (
        <section className="card animate-fade space-y-3">
          {design.showImages !== false && <img src="/diseno/portada.webp" alt="" width={1400} height={496} className="h-auto w-full rounded-xl" />}
          <p className="whitespace-pre-line text-sm">{design.presentation}</p>
          <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-5 text-olive-600" /> {consent.title}</h2>
          {consent.sections.map((s) => <div key={s.id}><h3 className="text-sm font-semibold">{s.heading}</h3><p className="whitespace-pre-line text-sm text-slate-700">{s.body}</p></div>)}
          <p className="text-sm"><strong>Responsable:</strong> {consent.responsible || "(por completar)"} · <strong>Contacto:</strong> {consent.contact || "(por completar)"}</p>
          <p className="alert-info whitespace-pre-line">{consent.privacyNotice}</p>
          {!consent.anonymous && (
            <label className="block"><span className="label">Código de participante (opcional; no escriba su nombre ni documento)</span>
              <input className="input max-w-xs" maxLength={20} value={code} onChange={(e) => setCode(e.target.value.replace(/[^A-Za-z0-9-]/g, ""))} />
            </label>
          )}
          <label className="flex cursor-pointer gap-3 rounded-xl border border-olive-200 bg-olive-50 p-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-olive-600" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
            {consent.checkboxLabel}
          </label>
          <p className="text-xs text-slate-500">{consent.declineLabel}</p>
          {error && <p className="alert-error" role="alert">{error}</p>}
          <button className="btn-primary" disabled={!accepted || busy} onClick={start}>Comenzar</button>
        </section>
      )}
      {step === "form" && (
        <form onSubmit={submit} className="animate-fade space-y-4" noValidate>
          <p className="card whitespace-pre-line text-sm">{design.instructions}</p>
          {design.showProgress && (
            <div className="sticky top-0 z-10 rounded-xl border bg-white/95 p-3 shadow-sm">
              <div className="mb-1 flex justify-between text-xs"><span>Progreso</span><span>{done} de {questions.length} ({percent}%)</span></div>
              <div className="h-2 rounded-full bg-olive-100" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-olive-600 transition-all" style={{ width: `${percent}%` }} /></div>
            </div>
          )}
          {questions.map((q, i) => {
            const scale = scales.find((s) => s.id === q.scaleId);
            return (
              <fieldset key={q.id} id={`q-${q.id}`} className={`min-w-0 ${design.layout === "clasico" ? "card" : "card shadow-md"} ${missing.includes(q.id) ? "border-red-400" : ""}`}>
                <legend className="sr-only">{q.text}</legend>
                <p className={`mb-3 font-medium ${design.layout === "visual" ? "text-center text-lg" : ""}`}>
                  {design.showNumbers && <span className="mr-2 text-olive-600">{i + 1}.</span>}{q.text || "(sin texto)"}{q.required && <span className="text-red-600"> *</span>}
                </p>
                {scale && <OptionPicker scale={scale} name={q.id} value={answers[q.id]} onChange={(v) => answer(q.id, v)} layout={design.layout} />}
              </fieldset>
            );
          })}
          {error && <p className="alert-error" role="alert">{error}</p>}
          <button className="btn-primary w-full py-3" disabled={busy}>{busy ? "Enviando…" : onSubmit ? "Enviar respuestas" : "Probar envío (no se guarda)"}</button>
        </form>
      )}
      {step === "done" && (
        <section className="card animate-fade space-y-2 text-center">
          {design.showImages !== false
            ? <img src="/diseno/gracias.webp" alt="" width={600} height={452} className="mx-auto h-auto w-full max-w-xs" />
            : <Check className="mx-auto size-10 text-green-600" />}
          <p className="whitespace-pre-line">{design.thanks}</p>
          {!onSubmit && <button className="btn-ghost" onClick={() => { setStep("consent"); setAnswers({}); setAccepted(false); }}>Reiniciar vista previa</button>}
        </section>
      )}
    </div>
  );
}
