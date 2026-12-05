"use client";

import Link from "next/link";
import { createContext, useContext, useState } from "react";
import { createPortal } from "react-dom";
import { CircleAlert, X } from "lucide-react";

const Region = createContext<HTMLElement | null>(null);
const Close = createContext<() => void>(() => {});

/** Opción dentro de un aviso: lleva a la pantalla y cierra el aviso. */
export function ToastLink({ href, children }: { href: string; children: React.ReactNode }) {
  const close = useContext(Close);
  return <Link className="font-semibold underline" href={href} onClick={close}>{children}</Link>;
}

/** Esquina donde se apilan los avisos. No bloquea la pantalla. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [region, setRegion] = useState<HTMLElement | null>(null);
  return (
    <Region.Provider value={region}>
      {children}
      <div ref={setRegion} aria-live="polite" className="fixed right-4 top-16 z-30 lg:top-4 flex max-h-[70vh] w-[min(23rem,calc(100vw-2rem))] flex-col gap-3 overflow-y-auto overflow-x-hidden" />
    </Region.Provider>
  );
}

/** Aviso de algo que falta: permanece hasta que se cierra con la X o se elige su opción. */
export function Toast({ title, children, action }: { title: string; children?: React.ReactNode; action?: (close: () => void) => React.ReactNode }) {
  const region = useContext(Region);
  const [closed, setClosed] = useState(false);
  if (closed || !region) return null;
  const close = () => setClosed(true);
  return createPortal(
    <Close.Provider value={close}>
      <section aria-label={title} onKeyDown={(e) => { if (e.key === "Escape") close(); }}
        className="animate-slide shrink-0 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 shadow-lg">
        <div className="flex items-start gap-3">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-amber-700" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{title}</p>
            {children && <div className="mt-1">{children}</div>}
            {action && <div className="mt-3">{action(close)}</div>}
          </div>
          <button type="button" className="icon-btn -mr-2 -mt-2 text-amber-900 hover:bg-amber-100" aria-label="Cerrar aviso" onClick={close}><X className="size-4" /></button>
        </div>
      </section>
    </Close.Provider>,
    region,
  );
}
