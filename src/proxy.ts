import { NextResponse, type NextRequest } from "next/server";

// Redirección optimista; la verificación real de la sesión se hace en el servidor.
export function proxy(req: NextRequest) {
  if (!req.cookies.has("it_session")) return NextResponse.redirect(new URL("/login", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/panel/:path*", "/proyectos/:path*"] };
