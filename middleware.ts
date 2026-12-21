import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  STAFF_HOME_PATH,
  STAFF_LOGIN_PATH,
  isStaffRole,
  readSessionFromToken,
} from "./backend/session-token";
import { isPublicPath, isStaffPreviewPath } from "./lib/public-paths";

function isStaffPath(pathname: string) {
  return pathname === STAFF_HOME_PATH || pathname.startsWith(`${STAFF_HOME_PATH}/`);
}

function isStaffLoginPath(pathname: string) {
  return pathname === STAFF_LOGIN_PATH || pathname.startsWith(`${STAFF_LOGIN_PATH}/`);
}

function applySecurityHeaders(response: NextResponse, pathname: string) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  // Staff y API: no cachear respuestas con sesión
  if (pathname.startsWith("/staff") || pathname.startsWith("/api/") || pathname.startsWith("/acceso-personal")) {
    response.headers.set("Cache-Control", "private, no-store");
  }
  return response;
}

function continueWithPath(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  return applySecurityHeaders(
    NextResponse.next({ request: { headers: requestHeaders } }),
    request.nextUrl.pathname
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await readSessionFromToken(request.cookies.get(SESSION_COOKIE)?.value);
  const role = String(session?.role || "");
  const staffSession = Boolean(session && isStaffRole(role));

  // Personal: no mezclar con la web de clientes; solo panel (o login si aún no hay sesión)
  if (staffSession) {
    // El blog público se deja ver al personal para que compruebe cómo queda lo que publica
    if (isStaffPath(pathname) || pathname.startsWith("/api/") || isStaffPreviewPath(pathname)) {
      return continueWithPath(request);
    }
    return applySecurityHeaders(
      NextResponse.redirect(new URL(STAFF_HOME_PATH, request.url)),
      pathname
    );
  }

  if (isStaffPath(pathname)) {
    if (!session) {
      return applySecurityHeaders(
        NextResponse.redirect(new URL(STAFF_LOGIN_PATH, request.url)),
        pathname
      );
    }
    return applySecurityHeaders(NextResponse.redirect(new URL("/food", request.url)), pathname);
  }

  // Cliente ya logueado no necesita la pantalla de acceso del personal
  if (session && isStaffLoginPath(pathname)) {
    return applySecurityHeaders(NextResponse.redirect(new URL("/food", request.url)), pathname);
  }

  if (isPublicPath(pathname)) {
    return continueWithPath(request);
  }

  if (session) {
    return continueWithPath(request);
  }

  const signInUrl = new URL("/sign-in", request.url);
  // Solo rutas internas relativas (evita open redirect a sitios externos)
  const redirectTarget = pathname.startsWith("/") && !pathname.startsWith("//") ? pathname : "/food";
  signInUrl.searchParams.set("redirect", redirectTarget);
  return applySecurityHeaders(NextResponse.redirect(signInUrl), pathname);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
  ],
};
