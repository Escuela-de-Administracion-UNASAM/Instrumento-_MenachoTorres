import "server-only";
import { env } from "./env";
import { AppError } from "./errors";

export async function callN8n<T>(path: string, action: string, payload: object, timeoutMs = 20_000): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${env("N8N_BASE_URL").replace(/\/$/, "")}/webhook/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-webhook-secret": env("N8N_WEBHOOK_SECRET") },
      body: JSON.stringify({ action, payload }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    console.error("n8n sin conexión", path, action, (e as Error).message);
    throw new AppError("No se pudo conectar con el servidor de datos (n8n). Inténtalo de nuevo.", 502);
  }
  const body = (await res.json().catch(() => null)) as { ok?: boolean; data?: T; error?: string; status?: number } | null;
  if (!res.ok || !body || typeof body.ok !== "boolean") {
    console.error("n8n respondió de forma inesperada", path, action, res.status);
    throw new AppError("El servidor de datos (n8n) respondió con un error. Revisa que los flujos estén activos.", 502);
  }
  if (!body.ok) throw new AppError(body.error ?? "Operación rechazada", body.status ?? 400);
  return body.data as T;
}
