"use client";

import Link from "next/link";
import { useActionState } from "react";
import { GraduationCap, Loader2 } from "lucide-react";
import { loginAction, registerAction } from "@/app/actions";

export function AuthForm({ mode }: { mode: "login" | "registro" }) {
  const register = mode === "registro";
  const [state, action, pending] = useActionState(register ? registerAction : loginAction, undefined);
  const field = (name: string, label: string, type = "text", auto?: string) => (
    <label className="block">
      <span className="label">{label}</span>
      <input className="input" name={name} type={type} autoComplete={auto} required defaultValue={state?.values?.[name]} />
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
        <h2 className="font-semibold">{register ? "Crear cuenta de investigador" : "Iniciar sesión"}</h2>
        {register && field("name", "Nombre", "text", "name")}
        {field("email", "Correo", "email", "email")}
        {field("password", register ? "Contraseña (mínimo 10 caracteres)" : "Contraseña", "password", register ? "new-password" : "current-password")}
        {register && field("code", "Código de invitación", "password", "off")}
        {state?.error && <p className="alert-error" role="alert">{state.error}</p>}
        <button className="btn-primary w-full" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" />}
          {register ? "Registrarme" : "Entrar"}
        </button>
        <p className="text-center text-sm text-slate-600">
          {register ? "¿Ya tienes cuenta? " : "¿No tienes cuenta? "}
          <Link className="font-medium text-violet-700 underline" href={register ? "/login" : "/registro"}>
            {register ? "Inicia sesión" : "Regístrate"}
          </Link>
        </p>
      </form>
    </main>
  );
}
