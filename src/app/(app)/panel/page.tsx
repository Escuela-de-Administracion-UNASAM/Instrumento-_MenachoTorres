import Link from "next/link";
import { Database, FolderOpen, PlusCircle } from "lucide-react";
import { repo } from "@/lib/server/repo";
import { requirePageSession } from "@/lib/server/session";
import { TABLE_CAPACITY_BYTES } from "@/lib/types";
import { DeleteProject, DemoButton } from "./PanelActions";

export default async function Panel() {
  const { userId } = await requirePageSession();
  const [projects, usage] = await Promise.all([repo.projects.list(userId), repo.projects.usage().catch(() => null)]);
  const percent = usage ? Math.min(100, (usage.bytes * 100) / TABLE_CAPACITY_BYTES) : 0;
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Mis proyectos</h1>
        <div className="flex flex-wrap gap-2">
          <DemoButton />
          <Link href="/proyectos/nuevo" className="btn-primary"><PlusCircle className="size-4" /> Nuevo proyecto</Link>
        </div>
      </div>
      <section className="space-y-3">
        {projects.length === 0 && (
          <div className="card animate-fade space-y-4 text-center">
            <FolderOpen className="mx-auto size-10 text-olive-500" />
            <div>
              <h2 className="text-lg font-semibold">Te damos la bienvenida</h2>
              <p className="mt-1 text-sm text-slate-600">Crea tu encuesta, compártela y recoge las respuestas.</p>
            </div>
            <p className="text-sm text-slate-600">Si es tu primera vez, empieza con <strong>Ver un ejemplo</strong>.</p>
          </div>
        )}
        {projects.map((p) => (
          <div key={p.id} className="card flex flex-wrap items-center justify-between gap-3 animate-fade">
            <div className="min-w-0">
              <h2 className="font-semibold">{p.title}</h2>
              <p className="text-xs text-slate-500">
                {p.isDemo && <span className="badge mr-2 bg-violet-100 text-violet-800">Demostración ficticia</span>}
                Actualizado: {new Date(p.updatedAt).toLocaleString("es-PE", { timeZone: "America/Lima" })}
              </p>
            </div>
            <div className="flex gap-2">
              <Link className="btn-primary" href={`/proyectos/${p.id}/configuracion`}>Continuar</Link>
              <DeleteProject id={p.id} title={p.title} />
            </div>
          </div>
        ))}
      </section>
      {(!usage || percent > 50) && <section className="card mt-6">
        <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Database className="size-4 text-olive-600" /> Espacio de almacenamiento</h2>
        {usage ? (
          <>
            <div className="h-2 overflow-hidden rounded-full bg-olive-100"><div className={`h-full ${percent > 80 ? "bg-red-500" : "bg-olive-500"}`} style={{ width: `${Math.max(percent, 1)}%` }} /></div>
            <p className="mt-2 text-xs text-slate-600">Uso estimado: {(usage.bytes / 1024 / 1024).toFixed(2)} MB de 50 MB, compartidos por todas las cuentas.</p>
            {percent > 80 && <p className="alert-warn mt-2">Queda poco espacio. Descarga tus resultados y elimina proyectos o imágenes que no uses.</p>}
          </>
        ) : <p className="text-xs text-slate-600">No se pudo calcular el uso.</p>}
      </section>}
    </>
  );
}
