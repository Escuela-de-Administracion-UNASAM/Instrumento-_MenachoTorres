"use client";

import { useState } from "react";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { Problems } from "@/components/Guide";
import { useProject } from "@/components/ProjectStore";
import { SurveyView } from "@/components/Survey";
import { PageHeader } from "@/components/ui";
import { publishProblems, toSnapshot } from "@/lib/trace";

const SIZES = [["PC", "max-w-full", Monitor], ["Tableta", "max-w-2xl", Tablet], ["Celular", "max-w-sm", Smartphone]] as const;

export default function VistaPrevia() {
  const { project } = useProject();
  const [size, setSize] = useState(0);
  const problems = publishProblems(project);
  return (
    <>
      <PageHeader title="Vista previa">
        {SIZES.map(([name, , Icon], i) => <button key={name} className={size === i ? "btn-violet" : "btn-ghost"} onClick={() => setSize(i)}><Icon className="size-4" /> {name}</button>)}
      </PageHeader>
      {!!problems.length && <div className="mb-4"><Problems id={project.id} problems={problems} /></div>}
      <div className={`mx-auto rounded-3xl border bg-[#f5f6f4] p-2 transition-all sm:p-4 ${SIZES[size][1]}`}>
        <SurveyView snapshot={toSnapshot(project)} />
      </div>
    </>
  );
}
