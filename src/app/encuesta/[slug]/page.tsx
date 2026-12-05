import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { repo } from "@/lib/server/repo";
import { idSchema } from "@/lib/types";
import { PublicSurvey } from "./PublicSurvey";

export const metadata: Metadata = { title: "Encuesta", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!idSchema.safeParse(slug).success) notFound();
  const pub = await repo.surveys.getBySlug(slug);
  if (!pub) notFound();
  return (
    <main className="p-3 sm:p-6">
      {pub.isOpen ? <PublicSurvey slug={slug} version={pub.publishedAt} snapshot={pub.snapshot} /> : (
        <div className="card mx-auto max-w-lg text-center"><h1 className="font-semibold">{pub.snapshot.title}</h1><p className="mt-2 text-sm text-slate-600">Esta encuesta está cerrada y no recibe respuestas.</p></div>
      )}
    </main>
  );
}
