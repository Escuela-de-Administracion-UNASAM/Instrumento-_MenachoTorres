import "server-only";

export function env(name: "N8N_BASE_URL" | "N8N_WEBHOOK_SECRET" | "AUTH_SECRET") {
  const v = process.env[name];
  if (!v) throw new Error(`Falta la variable de entorno ${name}`);
  if (name === "AUTH_SECRET" && v.length < 32) throw new Error("AUTH_SECRET debe tener al menos 32 caracteres");
  return v;
}
