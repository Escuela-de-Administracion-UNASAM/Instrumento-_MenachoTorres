import { randomBytes } from "node:crypto";
import { z } from "zod";
import { uid } from "@/lib/ids";
import { AppError } from "@/lib/server/errors";
import { handler, readBody } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/ratelimit";
import { repo } from "@/lib/server/repo";
import { requireApiSession } from "@/lib/server/session";
import { computeResults } from "@/lib/stats";
import { publishProblems, toSnapshot } from "@/lib/trace";
import { idSchema, snapshotSchema } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req, { params }: Ctx) => {
  const { userId } = await requireApiSession();
  const id = idSchema.parse((await params).id);
  const publication = await repo.surveys.getByProject(userId, id);
  const results = publication ? computeResults(publication.snapshot, await repo.results.list(userId, id)) : null;
  return { publication, results };
});

export const POST = handler(async (req, { params }: Ctx) => {
  const { userId } = await requireApiSession();
  rateLimit(`pub:${userId}`, 30, 60_000);
  const id = idSchema.parse((await params).id);
  const { action } = await readBody(req, z.object({ action: z.enum(["publish", "open", "close"]) }));
  const current = await repo.surveys.getByProject(userId, id);
  if (action !== "publish") {
    if (!current) throw new AppError("La encuesta aún no se ha publicado.", 404);
    const next = { ...current, isOpen: action === "open" };
    await repo.surveys.save(userId, next);
    return { publication: next };
  }
  const project = await repo.projects.get(userId, id);
  const problems = publishProblems(project);
  if (problems.length) throw new AppError(problems.join(" "));
  const publication = {
    slug: current?.slug ?? uid(randomBytes(3).toString("hex")),
    projectId: id,
    isOpen: true,
    publishedAt: new Date().toISOString(),
    snapshot: snapshotSchema.parse(toSnapshot(project)),
  };
  await repo.surveys.save(userId, publication);
  return { publication };
});
