import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg p-8">
      <div className="card space-y-3">
        <h1 className="text-lg font-semibold">No encontrado</h1>
        <p className="text-sm text-slate-600">La página o el recurso no existe, o no tienes acceso.</p>
        <Link className="btn-primary" href="/panel">Ir al panel</Link>
      </div>
    </main>
  );
}
