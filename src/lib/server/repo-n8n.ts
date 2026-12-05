import "server-only";
import { defaultCore } from "../defaults";
import type { Project, ProjectSummary, Publication, Review, SurveyResponse } from "../types";
import { callN8n } from "./n8n";
import type { Repository, UserRecord } from "./repo";

const parse = <T>(s: unknown, fallback: T): T => {
  try {
    return typeof s === "string" && s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
};

type PubRow = { slug: string; projectId: string; isOpen: boolean; publishedAt: string; snapshot: string } | null;
const toPub = (r: PubRow): Publication | null =>
  r ? { slug: r.slug, projectId: r.projectId, isOpen: !!r.isOpen, publishedAt: r.publishedAt, snapshot: JSON.parse(r.snapshot) } : null;

export const n8nRepository: Repository = {
  users: {
    findByEmail: (email) => callN8n<UserRecord | null>("it-auth", "find", { email }),
    create: async (u) => {
      await callN8n("it-auth", "create", { userId: u.id, email: u.email, name: u.name, passwordHash: u.passwordHash, registeredAt: new Date().toISOString() });
    },
  },
  projects: {
    list: async (userId) => {
      const rows = await callN8n<ProjectSummary[]>("it-proyectos", "list", { userId });
      return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    get: async (userId, id) => {
      const r = await callN8n<{ id: string; isDemo: boolean; updatedAt: string; core: string; questions: string; scales: string }>("it-proyectos", "get", { userId, projectId: id });
      return { id: r.id, isDemo: !!r.isDemo, updatedAt: r.updatedAt, core: parse(r.core, defaultCore()), questions: parse(r.questions, []), scales: parse(r.scales, []) } satisfies Project;
    },
    create: async (userId, p) => {
      await callN8n("it-proyectos", "create", {
        userId, projectId: p.id, title: p.core.config.title, isDemo: p.isDemo,
        core: JSON.stringify(p.core), questions: JSON.stringify(p.questions), scales: JSON.stringify(p.scales),
        modifiedAt: new Date().toISOString(),
      });
    },
    update: async (userId, id, patch) => {
      const updatedAt = new Date().toISOString();
      await callN8n("it-proyectos", "update", {
        userId, projectId: id, modifiedAt: updatedAt,
        title: patch.core ? patch.core.config.title : null,
        core: patch.core ? JSON.stringify(patch.core) : null,
        questions: patch.questions ? JSON.stringify(patch.questions) : null,
        scales: patch.scales ? JSON.stringify(patch.scales) : null,
      });
      return { updatedAt };
    },
    remove: async (userId, id) => {
      await callN8n("it-proyectos", "delete", { userId, projectId: id });
    },
    usage: () => callN8n<{ bytes: number }>("it-proyectos", "usage", {}),
  },
  surveys: {
    getByProject: async (userId, projectId) => toPub(await callN8n<PubRow>("it-encuesta", "getByProject", { userId, projectId })),
    getBySlug: async (slug) => toPub(await callN8n<PubRow>("it-encuesta", "getBySlug", { slug })),
    save: async (userId, p) => {
      await callN8n("it-encuesta", "publish", { userId, projectId: p.projectId, slug: p.slug, isOpen: p.isOpen, publishedAt: p.publishedAt, snapshot: JSON.stringify(p.snapshot) });
    },
    start: async (slug, r) => {
      await callN8n("it-encuesta", "start", { slug, responseId: r.id, participantCode: r.participantCode, consentAt: r.consentAt });
    },
    submit: async (slug, responseId, answers, completedAt) => {
      await callN8n("it-encuesta", "submit", { slug, responseId, answers: JSON.stringify(answers), completedAt });
    },
  },
  results: {
    list: async (userId, projectId) => {
      const rows = await callN8n<{ responseId: string; status: string; answers: string; participantCode: string; consentAt: string; completedAt: string }[]>("it-resultados", "list", { userId, projectId });
      return rows.map((r): SurveyResponse => ({
        id: r.responseId, status: r.status === "completa" ? "completa" : "pendiente", answers: parse(r.answers, {}),
        participantCode: r.participantCode ?? "", consentAt: r.consentAt ?? "", completedAt: r.completedAt ?? "",
      }));
    },
  },
  reviews: {
    list: async (userId, projectId) => {
      const rows = await callN8n<{ review: string }[]>("it-validacion", "list", { userId, projectId });
      return rows.map((r) => parse<Review | null>(r.review, null)).filter((r): r is Review => !!r);
    },
    save: async (userId, projectId, review) => {
      await callN8n("it-validacion", "save", { userId, projectId, reviewId: review.id, review: JSON.stringify(review), modifiedAt: new Date().toISOString() });
    },
    remove: async (userId, projectId, reviewId) => {
      await callN8n("it-validacion", "delete", { userId, projectId, reviewId });
    },
  },
};
