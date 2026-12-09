import { NextResponse } from "next/server";
import { auth } from "@/auth";

/**
 * Proteção de rotas por papel. A checagem é repetida em cada página e
 * Server Action (getUsuario/exigirGestor); o proxy só evita renderizar.
 */
export default auth((req) => {
  const { pathname } = req.nextUrl;
  const user = req.auth?.user;
  const emLogin = pathname === "/login";

  if (!user) {
    if (emLogin) return NextResponse.next();
    const url = new URL("/login", req.url);
    if (pathname !== "/") url.searchParams.set("de", pathname);
    return NextResponse.redirect(url);
  }

  const inicio = user.papel === "GESTOR" ? "/gestor" : "/catalogo";
  if (emLogin || pathname === "/") return NextResponse.redirect(new URL(inicio, req.url));
  if (pathname.startsWith("/gestor") && user.papel !== "GESTOR") {
    return NextResponse.redirect(new URL("/catalogo?acesso=negado", req.url));
  }
  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
