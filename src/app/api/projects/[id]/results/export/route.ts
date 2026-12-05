import { z } from "zod";
import { csv, responseSheets, toXlsx } from "@/lib/export/sheets";
import { AppError } from "@/lib/server/errors";
import { fileResponse } from "@/lib/server/files";
import { handler } from "@/lib/server/http";
import { repo } from "@/lib/server/repo";
import { requireApiSession } from "@/lib/server/session";
import { idSchema } from "@/lib/types";

export const GET = handler(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const { userId } = await requireApiSession();
  const id = idSchema.parse((await params).id);
  const format = z.enum(["xlsx", "csv"]).parse(new URL(req.url).searchParams.get("format"));
  const pub = await repo.surveys.getByProject(userId, id);
  if (!pub) throw new AppError("La encuesta aún no se ha publicado.", 404);
  const sheets = responseSheets(pub, await repo.results.list(userId, id));
  const name = `respuestas-${pub.snapshot.title}`;
  if (format === "xlsx") return fileResponse(await toXlsx(sheets), name, "xlsx");
  const [values, , questions] = sheets;
  // En CSV los encabezados llevan el texto completo de cada pregunta.
  const head = values.rows[0].map((h, i) => (i < 3 ? h : `${h}. ${questions.rows[i - 2][1]}`));
  return fileResponse(csv([head, ...values.rows.slice(1)]), name, "csv");
});
