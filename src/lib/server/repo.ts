import "server-only";
import type { Core, Project, ProjectSummary, Publication, Question, Review, Scale, Snapshot, SurveyResponse } from "../types";
import { n8nRepository } from "./repo-n8n";

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
}

/** Única puerta de acceso a datos: para migrar de base de datos basta otra implementación. */
export interface Repository {
  users: {
    findByEmail(email: string): Promise<UserRecord | null>;
    create(user: UserRecord): Promise<void>;
  };
  projects: {
    list(userId: string): Promise<ProjectSummary[]>;
    get(userId: string, id: string): Promise<Project>;
    create(userId: string, project: Omit<Project, "updatedAt">): Promise<void>;
    update(userId: string, id: string, patch: { core?: Core; questions?: Question[]; scales?: Scale[] }): Promise<{ updatedAt: string }>;
    remove(userId: string, id: string): Promise<void>;
    usage(): Promise<{ bytes: number }>;
  };
  surveys: {
    getByProject(userId: string, projectId: string): Promise<Publication | null>;
    getBySlug(slug: string): Promise<Publication | null>;
    save(userId: string, publication: Publication): Promise<void>;
    start(slug: string, response: SurveyResponse): Promise<void>;
    submit(slug: string, responseId: string, answers: Record<string, number>, completedAt: string): Promise<void>;
  };
  results: {
    list(userId: string, projectId: string): Promise<SurveyResponse[]>;
  };
  reviews: {
    list(userId: string, projectId: string): Promise<Review[]>;
    save(userId: string, projectId: string, review: Review): Promise<void>;
    remove(userId: string, projectId: string, reviewId: string): Promise<void>;
  };
}

export type { Snapshot };
export const repo: Repository = n8nRepository;
