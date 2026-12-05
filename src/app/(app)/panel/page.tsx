import Link from "next/link";
import { Database, FileText, FolderOpen, Layers, ListChecks, PlusCircle, Users } from "lucide-react";
import { listIndicators } from "@/lib/trace";
import { repo } from "@/lib/server/repo";
import { requirePageSession } from "@/lib/server/session";
import { TABLE_CAPACITY_BYTES } from "@/lib/types";
import { DeleteProject, DemoButton } from "./PanelActions";

export default async function Panel() {
  const { userId } = await requirePageSession();
  const [projects, usage] = await Promise.all([repo.projects.list(userId), repo.projects.usage().catch(() => null)]);
  const recent = projects[0] ? await repo.projects.get(userId, projects[0].id) : null;
  const responses = recent ? await repo.results.list(userId, recent.id) : [];
  const percent = usage ? Math.min(100, (usage.bytes * 100) / TABLE_CAPACITY_BYTES) : 0;
  const stats = recent
    ? [
        ["Variables", recent.core.variables.length, Layers],
        ["Indicadores", listIndicators(recent.core.variables).length, FileText],
        ["Preguntas", recent.questions.length, ListChecks],
        ["Respuestas completas", responses.filter((r) => r.status === "completa").length, Users],
      ] as const
    : [];
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Mis proyectos</h1>
        <div className="flex flex-wrap gap-2">
          <DemoButton />
          <Link href="/proyectos/nuevo" className="btn-primary"><PlusCircle className="size-4" /> Nuevo proyecto</Link>
        </div>
      </div>
      {recent && (
        <section className="mb-6 animate-fade">
          <p className="mb-2 text-sm text-slate-600">Resumen del proyecto más reciente: <strong>{recent.core.config.title}</strong></p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map(([label, value, Icon]) => (
              <div key={label} className="card">
                <Icon className="mb-2 size-5 text-violet-600" />
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-xs text-slate-500">{label}</p>
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="space-y-3">
        {projects.length === 0 && (
          <div className="card animate-fade space-y-4 text-center">
            <FolderOpen className="mx-auto size-10 text-olive-500" />
            <div>
              <h2 className="text-lg font-semibold">Te damos la bienvenida</h2>
              <p className="mt-1 text-sm text-slate-600">Aquí creas la encuesta de tu investigación, la compartes y recoges las respuestas.</p>
            </div>
            <ol className="grid gap-3 text-left text-sm sm:grid-cols-3">
              {[["Prepara", "Datos de tu estudio y las variables que vas a medir."], ["Construye", "Preguntas, opciones de respuesta y consentimiento."], ["Comparte", "Publica, envía el enlace o QR y revisa los resultados."]].map(([title, text], i) => (
                <li key={title} className="rounded-xl bg-olive-50 p-3"><strong className="block">{i + 1}. {title}</strong>{text}</li>
              ))}
            </ol>
            <p className="text-sm text-slate-600">¿Primera vez? Pulsa <strong>Ver un ejemplo</strong> para explorar un proyecto ficticio ya armado, o <strong>Nuevo proyecto</strong> para empezar el tuyo.</p>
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
      <section className="card mt-6">
        <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Database className="size-4 text-olive-600" /> Espacio de almacenamiento</h2>
        {usage ? (
          <>
            <div className="h-2 overflow-hidden rounded-full bg-olive-100"><div className={`h-full ${percent > 80 ? "bg-red-500" : "bg-olive-500"}`} style={{ width: `${Math.max(percent, 1)}%` }} /></div>
            <p className="mt-2 text-xs text-slate-600">Uso estimado: {(usage.bytes / 1024 / 1024).toFixed(2)} MB de 50 MB, compartidos por todas las cuentas.</p>
            {percent > 80 && <p className="alert-warn mt-2">Queda poco espacio. Descarga tus resultados y elimina proyectos o imágenes que no uses.</p>}
          </>
        ) : <p className="text-xs text-slate-600">No se pudo calcular el uso.</p>}
      </section>
    </>
  );
}
