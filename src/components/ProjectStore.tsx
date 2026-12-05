"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { MissingToast, StepFooter } from "./Guide";
import { ReportSteps } from "./NavStatus";
import { ToastProvider } from "./Toast";
import { STEPS } from "@/lib/guide";
import { api } from "@/lib/client";
import type { Core, Project, Question, Scale } from "@/lib/types";

type Part = "core" | "questions" | "scales";
type Data = { core: Core; questions: Question[]; scales: Scale[] };
interface Store {
  project: Project;
  setCore: (fn: (draft: Core) => void) => void;
  setQuestions: (fn: (prev: Question[]) => Question[]) => void;
  setScales: (fn: (prev: Scale[]) => Scale[]) => void;
  /** Guarda lo pendiente y devuelve true si todo quedó en el servidor. */
  flush: () => Promise<boolean>;
}
const Ctx = createContext<Store | null>(null);
export const useProject = () => useContext(Ctx)!;

export function ProjectProvider({ initial, children }: { initial: Project; children: React.ReactNode }) {
  const [data, setData] = useState<Data>({ core: initial.core, questions: initial.questions, scales: initial.scales });
  const [status, setStatus] = useState<"saved" | "dirty" | "saving" | "error">("saved");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Partial<Data> | null>(null);
  const latest = useRef(data);
  const dirty = useRef(new Set<Part>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const chain = useRef<Promise<boolean>>(Promise.resolve(true));
  const key = `it-draft-${initial.id}`;

  const writeDraft = useCallback(() => {
    try {
      if (!dirty.current.size) return localStorage.removeItem(key);
      localStorage.setItem(key, JSON.stringify(Object.fromEntries([...dirty.current].map((p) => [p, latest.current[p]]))));
    } catch {
      setError("No se pudo guardar el borrador local (almacenamiento del navegador lleno).");
    }
  }, [key]);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    chain.current = chain.current.then(async () => {
      if (!dirty.current.size) return true;
      const parts = [...dirty.current];
      const sent = Object.fromEntries(parts.map((p) => [p, latest.current[p]])) as Partial<Data>;
      setStatus("saving");
      try {
        await api(`/api/projects/${initial.id}`, { method: "PATCH", body: sent });
        for (const p of parts) if (latest.current[p] === sent[p]) dirty.current.delete(p);
        writeDraft();
        setError("");
        setStatus(dirty.current.size ? "dirty" : "saved");
        return !dirty.current.size;
      } catch (e) {
        setError((e as Error).message);
        setStatus("error");
        return false;
      }
    });
    return chain.current;
  }, [initial.id, writeDraft]);

  const change = useCallback(<P extends Part>(part: P, next: (prev: Data[P]) => Data[P]) => {
    latest.current = { ...latest.current, [part]: next(latest.current[part]) };
    dirty.current.add(part);
    setData(latest.current);
    setStatus("dirty");
    writeDraft();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 1500);
  }, [flush, writeDraft]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setDraft(JSON.parse(raw));
    } catch { localStorage.removeItem(key); }
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current.size) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("beforeunload", warn); void flush(); };
  }, [key, flush]);

  const report = useContext(ReportSteps);
  const done = STEPS.filter((s) => s.missing && !s.missing(data).length).map((s) => s.slug).join(",");
  useEffect(() => report({ id: initial.id, done }), [report, initial.id, done]);

  const store: Store = {
    project: { ...initial, ...data },
    setCore: (fn) => change("core", (prev) => { const c = structuredClone(prev); fn(c); return c; }),
    setQuestions: (fn) => change("questions", fn),
    setScales: (fn) => change("scales", fn),
    flush,
  };

  const restore = () => {
    for (const p of Object.keys(draft!) as Part[]) change(p, () => draft![p] as never);
    setDraft(null);
  };
  return (
    <Ctx.Provider value={store}>
      <ToastProvider>
        <div className="mb-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="min-w-0 flex-1 truncate text-sm font-semibold">{data.core.config.title || "Sin título"}</p>
            {initial.isDemo && <span className="badge bg-violet-100 text-violet-800">Ejemplo ficticio</span>}
            <span className="flex items-center gap-1 text-xs text-slate-600" role="status">
              {status === "saved" ? <><Check className="size-3.5" /> Guardado</> : status === "error" ? <><AlertTriangle className="size-3.5 text-red-700" /> Sin guardar</> : <><Loader2 className="size-3.5 animate-spin" /> Guardando…</>}
            </span>
            {status === "error" && <button className="btn-ghost" onClick={() => void flush()}>Reintentar</button>}
          </div>
        </div>
        {error && <p className="alert-error mb-4" role="alert">{error} Tu borrador se conserva en este navegador.</p>}
        {draft ? (
          <div className="card space-y-3">
            <p className="text-sm">Hay un <strong>borrador sin guardar</strong> en este navegador. ¿Quieres restaurarlo?</p>
            <div className="flex gap-2">
              <button className="btn-primary" onClick={restore}>Restaurar borrador</button>
              <button className="btn-ghost" onClick={() => { localStorage.removeItem(key); setDraft(null); }}>Descartar</button>
            </div>
          </div>
        ) : (
          <div className="animate-fade">
            {children}
            <StepFooter id={initial.id} data={data} />
            <MissingToast id={initial.id} data={data} />
          </div>
        )}
      </ToastProvider>
    </Ctx.Provider>
  );
}
