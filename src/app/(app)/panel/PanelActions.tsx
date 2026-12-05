"use client";

import { useActionState, useState, useTransition } from "react";
import { Loader2, Sparkles, Trash2 } from "lucide-react";
import { createProjectAction, deleteProjectAction } from "@/app/actions";

export function DemoButton() {
  const [state, action, pending] = useActionState(createProjectAction, undefined);
  return (
    <form action={action}>
      <input type="hidden" name="demo" value="1" />
      <button className="btn-ghost" disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4 text-violet-600" />} Cargar demostración
      </button>
      {state?.error && <p className="alert-error mt-2">{state.error}</p>}
    </form>
  );
}

export function DeleteProject({ id, title }: { id: string; title: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <div>
      <button
        className="btn-danger" disabled={pending}
        onClick={() => {
          if (!confirm(`Se eliminará «${title}» con sus preguntas, publicación, respuestas y evaluaciones. No se puede deshacer.`)) return;
          start(async () => {
            const r = await deleteProjectAction(id);
            if (r.error) setError(r.error);
            else localStorage.removeItem(`it-draft-${id}`);
          });
        }}
      >
        <Trash2 className="size-4" /> Eliminar
      </button>
      {error && <p className="alert-error mt-2">{error}</p>}
    </div>
  );
}
