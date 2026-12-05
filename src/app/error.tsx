"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-lg p-8">
      <div className="card space-y-3">
        <h1 className="text-lg font-semibold">Algo salió mal</h1>
        <p className="text-sm text-slate-600">No se pudo cargar la información. Comprueba la conexión y que los flujos de n8n estén activos.</p>
        <button className="btn-primary" onClick={reset}>Reintentar</button>
      </div>
    </main>
  );
}
