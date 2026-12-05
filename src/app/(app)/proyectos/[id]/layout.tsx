import { notFound } from "next/navigation";
import { ProjectProvider } from "@/components/ProjectStore";
import { AppError } from "@/lib/server/errors";
import { repo } from "@/lib/server/repo";
import { requirePageSession } from "@/lib/server/session";
import { idSchema } from "@/lib/types";

export default async function ProjectLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { userId } = await requirePageSession();
  if (!idSchema.safeParse(id).success) notFound();
  const project = await repo.projects.get(userId, id).catch((e) => {
    if (e instanceof AppError && e.status === 404) notFound();
    throw e;
  });
  return <ProjectProvider key={project.id} initial={project}>{children}</ProjectProvider>;
}
