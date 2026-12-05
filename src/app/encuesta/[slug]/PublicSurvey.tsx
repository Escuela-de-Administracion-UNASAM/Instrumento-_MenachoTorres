"use client";

import { useEffect, useState } from "react";
import { SurveyView } from "@/components/Survey";
import { api } from "@/lib/client";
import type { Snapshot } from "@/lib/types";

export function PublicSurvey({ slug, version, snapshot }: { slug: string; version: string; snapshot: Snapshot }) {
  const key = `it-resp-${slug}-${version}`;
  const [resume, setResume] = useState<boolean | null>(null);
  // Se lee después de montar para no romper la hidratación.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setResume(!!localStorage.getItem(key)), [key]);
  if (resume === null) return <p className="card mx-auto max-w-lg text-sm">Cargando…</p>;
  return (
    <SurveyView
      snapshot={snapshot}
      initialStarted={resume}
      draftKey={`${key}-answers`}
      onStart={async (participantCode) => {
        const { responseId } = await api<{ responseId: string }>(`/api/public/${slug}/start`, { method: "POST", body: { accepted: true, participantCode } });
        localStorage.setItem(key, responseId);
      }}
      onSubmit={async (answers) => {
        await api(`/api/public/${slug}/submit`, { method: "POST", body: { responseId: localStorage.getItem(key), answers } });
        localStorage.removeItem(key);
      }}
    />
  );
}
