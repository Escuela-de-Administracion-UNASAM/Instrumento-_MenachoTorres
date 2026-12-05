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
    throw new AppError("No pudimos conectar con el servicio de datos. Revisa tu conexión e inténtalo de nuevo en unos minutos.", 502);
  }
  const body = (await res.json().catch(() => null)) as { ok?: boolean; data?: T; error?: string; status?: number } | null;
  if (!res.ok || !body || typeof body.ok !== "boolean") {
    console.error("n8n respondió de forma inesperada", path, action, res.status, res.status === 404 ? "(¿el flujo está publicado?)" : res.status === 403 ? "(¿coincide N8N_WEBHOOK_SECRET con la credencial Header Auth?)" : "");
    throw new AppError("El servicio de datos no está disponible en este momento. Inténtalo en unos minutos; si continúa, avisa a la persona que administra la herramienta.", 502);
  }
  if (!body.ok) throw new AppError(body.error ?? "Operación rechazada", body.status ?? 400);
  return body.data as T;
}
