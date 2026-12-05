"use server";

import bcrypt from "bcryptjs";
import { timingSafeEqual, createHash } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { newProject } from "@/lib/defaults";
import { demoProject } from "@/lib/demo";
import { uid } from "@/lib/ids";
import { AppError } from "@/lib/server/errors";
import { clientIp, rateLimit } from "@/lib/server/ratelimit";
import { repo } from "@/lib/server/repo";
import { createSession, destroySession, requirePageSession } from "@/lib/server/session";
import { idSchema, loginSchema, registerSchema } from "@/lib/types";

export type FormState = { error?: string; values?: Record<string, string> } | undefined;

const fail = (e: unknown, form: FormData): FormState => {
  if (!(e instanceof AppError)) console.error(e);
  const values = Object.fromEntries(["name", "email", "title"].map((k) => [k, String(form.get(k) ?? "")]));
  return { error: e instanceof AppError ? e.message : "Ocurrió un error inesperado.", values };
};
const same = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
const DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEe.Y9Rr2yP4pnbqz1m5T6Hf3bS3v8Q0x1K";

export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    rateLimit(`reg:${clientIp(await headers())}`, 10, 15 * 60_000);
    const data = registerSchema.safeParse(Object.fromEntries(form));
    if (!data.success) throw new AppError(data.error.issues[0].message);
    const code = process.env.REGISTRATION_CODE;
    if (!code) throw new AppError("El registro está cerrado (no hay código de invitación configurado).", 403);
    if (!same(data.data.code, code)) throw new AppError("El código de invitación no es correcto.", 403);
    const { name, email, password } = data.data;
    const user = { id: uid("u"), name, email, passwordHash: await bcrypt.hash(password, 12) };
    await repo.users.create(user);
    await createSession({ userId: user.id, name, email });
  } catch (e) {
    return fail(e, form);
  }
  redirect("/panel");
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    const ip = clientIp(await headers());
    rateLimit(`login:${ip}`, 20, 15 * 60_000);
    const data = loginSchema.safeParse(Object.fromEntries(form));
    if (!data.success) throw new AppError(data.error.issues[0].message);
    rateLimit(`login:${ip}:${data.data.email}`, 8, 15 * 60_000);
    const user = await repo.users.findByEmail(data.data.email);
    const ok = await bcrypt.compare(data.data.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw new AppError("Correo o contraseña incorrectos.", 401);
    await createSession({ userId: user.id, name: user.name, email: user.email });
  } catch (e) {
    return fail(e, form);
  }
  redirect("/panel");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function createProjectAction(_: FormState, form: FormData): Promise<FormState> {
  const session = await requirePageSession();
  let id: string;
  try {
    rateLimit(`create:${session.userId}`, 20, 60 * 60_000);
    const demo = form.get("demo") === "1";
    const title = String(form.get("title") ?? "").trim().slice(0, 300);
    if (!demo && title.length < 3) throw new AppError("Escribe un título de al menos 3 caracteres.");
    const project = demo ? demoProject() : newProject(title);
    await repo.projects.create(session.userId, project);
    id = project.id;
  } catch (e) {
    return fail(e, form);
  }
  revalidatePath("/panel");
  redirect(`/proyectos/${id}/configuracion`);
}

export async function deleteProjectAction(id: string): Promise<{ error?: string }> {
  const session = await requirePageSession();
  try {
    await repo.projects.remove(session.userId, idSchema.parse(id));
  } catch (e) {
    console.error(e);
    return { error: e instanceof AppError ? e.message : "No se pudo eliminar el proyecto." };
  }
  revalidatePath("/panel");
  return {};
}
