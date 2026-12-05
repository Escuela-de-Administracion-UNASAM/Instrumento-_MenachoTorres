import { z } from "zod";
import { uid } from "@/lib/ids";
import { AppError } from "@/lib/server/errors";
import { handler, readBody } from "@/lib/server/http";
import { clientIp, rateLimit } from "@/lib/server/ratelimit";
import { repo } from "@/lib/server/repo";
import { idSchema } from "@/lib/types";

export const POST = handler(async (req, { params }: { params: Promise<{ slug: string }> }) => {
  const slug = idSchema.parse((await params).slug);
  // Los límites son amplios porque muchos encuestados pueden compartir una misma red.
  rateLimit(`start:${clientIp(req.headers)}`, 60, 10 * 60_000);
  rateLimit(`start-all:${slug}`, 300, 10 * 60_000);
  const body = await readBody(req, z.object({ accepted: z.literal(true, "Debes aceptar el consentimiento."), participantCode: z.string().regex(/^[A-Za-z0-9-]{0,20}$/).default("") }), 2000);
  const pub = await repo.surveys.getBySlug(slug);
  if (!pub) throw new AppError("Encuesta no encontrada.", 404);
  if (!pub.isOpen) throw new AppError("La encuesta está cerrada.", 409);
  const now = new Date().toISOString();
  const anonymous = pub.snapshot.consent.anonymous;
  const responseId = uid("r");
  await repo.surveys.start(slug, { id: responseId, status: "pendiente", answers: {}, participantCode: anonymous ? "" : body.participantCode, consentAt: anonymous ? now.slice(0, 10) : now, completedAt: "" });
  return { responseId };
});
