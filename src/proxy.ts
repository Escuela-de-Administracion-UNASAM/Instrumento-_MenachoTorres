import { jwtVerify, SignJWT } from "jose";
import { NextResponse, type NextRequest } from "next/server";

// Sin pantalla de acceso: cada navegador recibe en su primera visita una identidad de invitado
// firmada, y solo ve sus propios proyectos. Si se borran las cookies, se pierde el acceso a ellos.
const COOKIE = "it_session";
const MAX_AGE = 60 * 60 * 24 * 365;
const DAY = 60 * 60 * 24;

export async function proxy(req: NextRequest) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return NextResponse.next(); // la página mostrará el error de configuración
  const key = new TextEncoder().encode(secret);
  const current = req.cookies.get(COOKIE)?.value;
  const session = current ? await jwtVerify(current, key, { algorithms: ["HS256"] }).then((r) => r.payload, () => null) : null;

  let token: string | undefined;
  // Se renueva a diario para que no caduque mientras se use.
  if (!session || Date.now() / 1000 - (session.iat ?? 0) > DAY) {
    const who = session
      ? { userId: session.userId, name: session.name, email: session.email }
      : { userId: `g${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`, name: "Invitado", email: "" };
    token = await new SignJWT(who).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(key);
    req.cookies.set(COOKIE, token); // para que esta misma petición ya tenga sesión
  }

  const home = ["/", "/login", "/registro"].includes(req.nextUrl.pathname);
  const res = home ? NextResponse.redirect(new URL("/panel", req.url)) : NextResponse.next({ request: { headers: req.headers } });
  if (token)
    res.cookies.set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIE !== "1", path: "/", maxAge: MAX_AGE });
  return res;
}
export const config = { matcher: ["/", "/login", "/registro", "/panel/:path*", "/proyectos/:path*"] };
