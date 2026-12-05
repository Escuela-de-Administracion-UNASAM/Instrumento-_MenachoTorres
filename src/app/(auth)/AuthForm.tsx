"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff, GraduationCap, Loader2 } from "lucide-react";
import { loginAction, registerAction } from "@/app/actions";

export function AuthForm({ mode }: { mode: "login" | "registro" }) {
  const register = mode === "registro";
  const [state, action, pending] = useActionState(register ? registerAction : loginAction, undefined);
  const [visible, setVisible] = useState(false);
  const field = (name: string, label: string, type = "text", auto?: string, hint?: string) => (
    <label className="block">
      <span className="label">{label}</span>
      <input className="input" name={name} type={type} autoComplete={auto} required minLength={register && name === "password" ? 10 : undefined} defaultValue={state?.values?.[name]} />
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <div className="mb-6 text-center">
        <span className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-olive-600 text-white"><GraduationCap /></span>
        <h1 className="text-2xl font-bold tracking-tight">INSTRUMENTO DE TESIS</h1>
        <p className="mt-1 text-sm text-slate-600">Herramienta digital inteligente para la creación y validación de instrumentos científicos</p>
      </div>
      <form action={action} className="card animate-fade space-y-4">
        <div>
          <h2 className="font-semibold">{register ? "Crear mi cuenta" : "Entrar a mi cuenta"}</h2>
          <p className="mt-1 text-sm text-slate-600">{register ? "Es para quien investiga. Las personas encuestadas no necesitan cuenta." : "¿Es tu primera vez? Crea una cuenta con el enlace de abajo."}</p>
        </div>
        {register && field("name", "Nombre", "text", "name")}
        {field("email", "Correo electrónico", "email", "email")}
        {field("password", "Contraseña", visible ? "text" : "password", register ? "new-password" : "current-password", register ? "Usa al menos 10 caracteres." : undefined)}
        <button type="button" className="-mt-2 flex cursor-pointer items-center gap-1 text-xs font-medium text-violet-700" aria-pressed={visible} onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />} {visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        </button>
        {register && field("code", "Código de invitación", "text", "off", "Te lo entrega la persona que administra esta herramienta.")}
        {state?.error && <p className="alert-error" role="alert">{state.error}</p>}
        <button className="btn-primary w-full" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" />}
          {register ? "Crear mi cuenta" : "Entrar"}
        </button>
        <p className="text-center text-sm text-slate-600">
          {register ? "¿Ya tienes cuenta? " : "¿No tienes cuenta? "}
          <Link className="font-medium text-violet-700 underline" href={register ? "/login" : "/registro"}>
            {register ? "Inicia sesión" : "Crea tu cuenta"}
          </Link>
        </p>
      </form>
      <ol className="mt-6 space-y-1 text-sm text-slate-600" aria-label="Cómo funciona">
        <li><strong>1.</strong> Describe tu investigación y lo que quieres medir.</li>
        <li><strong>2.</strong> Crea las preguntas, con ayuda de IA si quieres.</li>
        <li><strong>3.</strong> Comparte el enlace y revisa las respuestas.</li>
      </ol>
    </main>
  );
}
