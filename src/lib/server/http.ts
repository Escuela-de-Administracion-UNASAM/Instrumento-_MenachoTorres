import "server-only";
import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { AppError } from "./errors";

const MAX_BODY = 2_500_000;

export function handler<C>(fn: (req: Request, ctx: C) => Promise<Response | object>) {
  return async (req: Request, ctx: C) => {
    try {
      if (req.method !== "GET") {
        const origin = req.headers.get("origin");
        const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
        if (origin && new URL(origin).host !== host) throw new AppError("Origen no permitido", 403);
      }
      const out = await fn(req, ctx);
      return out instanceof Response ? out : NextResponse.json(out);
    } catch (e) {
      if (e instanceof AppError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError) return NextResponse.json({ error: e.issues[0]?.message ?? "Datos no válidos" }, { status: 400 });
      console.error(e);
      return NextResponse.json({ error: "Ocurrió un error inesperado." }, { status: 500 });
    }
  };
}

export async function readBody<T extends z.ZodType>(req: Request, schema: T, max = MAX_BODY): Promise<z.infer<T>> {
  const text = await req.text();
  if (text.length > max) throw new AppError("La solicitud es demasiado grande", 413);
  let json: unknown;
  try {
    json = JSON.parse(text || "{}");
  } catch {
    throw new AppError("JSON no válido");
  }
  return schema.parse(json);
}
