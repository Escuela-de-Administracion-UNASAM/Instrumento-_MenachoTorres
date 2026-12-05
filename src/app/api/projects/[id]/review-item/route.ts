import { z } from "zod";
import { reviewItem } from "@/lib/server/ai";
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
  const body = await readBody(req, z.object({ text: z.string().trim().min(5, "Escribe el ítem antes de revisarlo").max(1000), indicatorId: z.string().max(64) }));
  const project = await repo.projects.get(userId, idSchema.parse((await params).id));
  return reviewItem(project, body.text, body.indicatorId);
});
