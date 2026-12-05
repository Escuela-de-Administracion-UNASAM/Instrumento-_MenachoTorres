import { z } from "zod";
import { AppError } from "@/lib/server/errors";
import { handler, readBody } from "@/lib/server/http";
import { clientIp, rateLimit } from "@/lib/server/ratelimit";
import { repo } from "@/lib/server/repo";
import { validateAnswers } from "@/lib/stats";
import { idSchema } from "@/lib/types";

export const POST = handler(async (req, { params }: { params: Promise<{ slug: string }> }) => {
  const slug = idSchema.parse((await params).slug);
  rateLimit(`submit:${clientIp(req.headers)}`, 60, 10 * 60_000);
  const body = await readBody(req, z.object({ responseId: idSchema, answers: z.record(idSchema, z.number().int()) }), 20_000);
  const pub = await repo.surveys.getBySlug(slug);
  if (!pub) throw new AppError("Encuesta no encontrada.", 404);
  if (!pub.isOpen) throw new AppError("La encuesta está cerrada.", 409);
  const problem = validateAnswers(pub.snapshot, body.answers);
  if (problem) throw new AppError(problem);
  const now = new Date().toISOString();
  await repo.surveys.submit(slug, body.responseId, body.answers, pub.snapshot.consent.anonymous ? now.slice(0, 10) : now);
  return { ok: true };
});
