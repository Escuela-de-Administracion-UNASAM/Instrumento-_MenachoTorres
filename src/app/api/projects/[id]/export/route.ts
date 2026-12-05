import { z } from "zod";
import { instrumentBlocks, operationalBlocks, reviewBlocks, surveyBlocks } from "@/lib/export/blocks";
import { toDocx } from "@/lib/export/docx";
import { toHtml } from "@/lib/export/html";
import { toPdf } from "@/lib/export/pdf";
import { csv, operationalSheet, questionRows, toXlsx } from "@/lib/export/sheets";
import { AppError } from "@/lib/server/errors";
import { fileResponse } from "@/lib/server/files";
import { handler } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/ratelimit";
import { repo } from "@/lib/server/repo";
import { requireApiSession } from "@/lib/server/session";
import { evaluationMatrix } from "@/lib/validation";
import { idSchema } from "@/lib/types";

const query = z.object({ format: z.enum(["pdf", "docx", "xlsx", "csv", "html"]), doc: z.enum(["survey", "instrument", "ficha", "matriz", "operacionalizacion"]), ref: z.string().max(64).default("") });

export const GET = handler(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const { userId } = await requireApiSession();
  rateLimit(`export:${userId}`, 40, 60_000);
  const id = idSchema.parse((await params).id);
  const { format, doc, ref } = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  const project = await repo.projects.get(userId, id);
  const title = project.core.config.title;

  if (doc === "matriz") {
    if (format !== "xlsx") throw new AppError("La matriz se exporta en Excel.");
    const reviews = await repo.reviews.list(userId, id);
    const m = evaluationMatrix(project.core, project.questions, reviews);
    const obs = [["Experto", "Ítem", "Observación"], ...reviews.flatMap((r) => project.questions.map((q, i) => [r.expertName, i + 1, r.items[q.id]?.observation ?? ""]).filter((x) => x[2]))];
    return fileResponse(await toXlsx([{ name: "Matriz", rows: [m.head, ...m.rows] }, { name: "Observaciones", rows: obs }]), `matriz-${title}`, "xlsx");
  }
  if (doc === "operacionalizacion") {
    const name = `operacionalizacion-${title}`;
    if (format === "xlsx") return fileResponse(await toXlsx([operationalSheet(project)]), name, "xlsx");
    if (format === "docx") return fileResponse(await toDocx(operationalBlocks(project), { landscape: true }), name, "docx");
    if (format === "pdf") return fileResponse(toPdf(operationalBlocks(project), { landscape: true }), name, "pdf");
    throw new AppError("La matriz se descarga en Word, Excel o PDF.");
  }
  if (doc === "survey") {
    if (format === "csv") return fileResponse(csv(questionRows(project)), title, "csv");
    if (format === "html") return fileResponse(toHtml(project), title, "html");
    if (format === "xlsx") {
      return fileResponse(await toXlsx([{ name: "Preguntas", rows: questionRows(project), widths: [6, 22, 22, 22, 60, 22, 50, 12, 30] }, operationalSheet(project)]), title, "xlsx");
    }
  }
  if (format !== "pdf" && format !== "docx") throw new AppError("Formato no disponible para este documento.");
  let blocks;
  if (doc === "survey") blocks = surveyBlocks(project);
  else if (doc === "instrument") {
    const ins = project.core.instruments.find((i) => i.id === ref);
    if (!ins) throw new AppError("Instrumento no encontrado.", 404);
    blocks = instrumentBlocks(project, ins);
  } else {
    const review = ref ? (await repo.reviews.list(userId, id)).find((r) => r.id === ref) : undefined;
    if (ref && !review) throw new AppError("Evaluación no encontrada.", 404);
    blocks = reviewBlocks(project, review);
  }
  return fileResponse(format === "pdf" ? toPdf(blocks) : await toDocx(blocks), doc === "survey" ? title : `${doc}-${title}`, format);
});
