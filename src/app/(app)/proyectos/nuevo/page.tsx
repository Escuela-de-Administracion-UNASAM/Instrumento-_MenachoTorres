"use client";

import { useActionState, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { createProjectAction } from "@/app/actions";
import { PageHeader } from "@/components/ui";

const KEY = "it-draft-new";

export default function NewProject() {
  const [state, action, pending] = useActionState(createProjectAction, undefined);
  const [title, setTitle] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setTitle(localStorage.getItem(KEY) ?? ""), []);
  return (
    <>
      <PageHeader title="Nuevo proyecto" description="Escribe el título; podrás completar el resto en la configuración." />
      <form action={action} onSubmit={() => localStorage.removeItem(KEY)} className="card max-w-xl space-y-4">
        <label className="block">
          <span className="label">Título de la investigación</span>
          <input className="input" name="title" required minLength={3} maxLength={300} value={title} onChange={(e) => { setTitle(e.target.value); localStorage.setItem(KEY, e.target.value); }} />
        </label>
        {state?.error && <p className="alert-error" role="alert">{state.error}</p>}
        <button className="btn-primary" disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" />} Crear proyecto</button>
      </form>
    </>
  );
}
