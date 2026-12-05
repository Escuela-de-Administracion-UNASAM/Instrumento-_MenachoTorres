import { handler, readBody } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/ratelimit";
import { repo } from "@/lib/server/repo";
import { requireApiSession } from "@/lib/server/session";
import { idSchema, projectPatchSchema } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req, { params }: Ctx) => {
  const { userId } = await requireApiSession();
  return repo.projects.get(userId, idSchema.parse((await params).id));
});

export const PATCH = handler(async (req, { params }: Ctx) => {
  const { userId } = await requireApiSession();
  rateLimit(`save:${userId}`, 120, 60_000);
  const patch = await readBody(req, projectPatchSchema);
  return repo.projects.update(userId, idSchema.parse((await params).id), patch);
});

export const DELETE = handler(async (_req, { params }: Ctx) => {
  const { userId } = await requireApiSession();
  await repo.projects.remove(userId, idSchema.parse((await params).id));
  return { ok: true };
});
