import { z } from "zod";
import { generateItems } from "@/lib/server/ai";
import { handler, readBody } from "@/lib/server/http";
import { clientIp, rateLimit } from "@/lib/server/ratelimit";
import { repo } from "@/lib/server/repo";
import { requireApiSession } from "@/lib/server/session";
import { idSchema } from "@/lib/types";

export const maxDuration = 60;

export const POST = handler(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const { userId } = await requireApiSession();
  rateLimit(`ai:${userId}`, 30, 10 * 60_000);
  rateLimit(`ai-ip:${clientIp(req.headers)}`, 60, 10 * 60_000); // los invitados pueden renovar su identidad
  const body = await readBody(req, z.object({ indicatorId: idSchema, scaleId: idSchema, count: z.number().int().min(1).max(8) }));
  const project = await repo.projects.get(userId, idSchema.parse((await params).id));
  return { items: await generateItems(project, body.indicatorId, body.scaleId, body.count) };
});
