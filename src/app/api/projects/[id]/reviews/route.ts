import { z } from "zod";
import { handler, readBody } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/ratelimit";
import { repo } from "@/lib/server/repo";
import { requireApiSession } from "@/lib/server/session";
import { idSchema, reviewSchema } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };
const ids = async ({ params }: Ctx) => ({ ...(await requireApiSession()), id: idSchema.parse((await params).id) });

export const GET = handler(async (_r, ctx: Ctx) => {
  const { userId, id } = await ids(ctx);
  return { reviews: await repo.reviews.list(userId, id) };
});
export const PUT = handler(async (req, ctx: Ctx) => {
  const { userId, id } = await ids(ctx);
  rateLimit(`review:${userId}`, 120, 60_000);
  await repo.reviews.save(userId, id, await readBody(req, reviewSchema, 400_000));
  return { ok: true };
});
export const DELETE = handler(async (req, ctx: Ctx) => {
  const { userId, id } = await ids(ctx);
  const { reviewId } = await readBody(req, z.object({ reviewId: idSchema }), 500);
  await repo.reviews.remove(userId, id, reviewId);
  return { ok: true };
});
