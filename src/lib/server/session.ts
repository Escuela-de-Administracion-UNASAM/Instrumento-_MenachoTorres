import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "./env";
import { AppError } from "./errors";

export const SESSION_COOKIE = "it_session";
export interface Session {
  userId: string;
  name: string;
  email: string;
}
const key = () => new TextEncoder().encode(env("AUTH_SECRET"));
const MAX_AGE = 60 * 60 * 24 * 7;

export async function createSession(s: Session) {
  const token = await new SignJWT({ ...s }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(key());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIE !== "1", path: "/", maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return { userId: String(payload.userId), name: String(payload.name), email: String(payload.email) };
  } catch {
    return null;
  }
}

export async function requirePageSession() {
  return (await getSession()) ?? redirect("/login");
}

export async function requireApiSession() {
  const s = await getSession();
  if (!s) throw new AppError("Tu sesión ha expirado. Inicia sesión de nuevo.", 401);
  return s;
}
