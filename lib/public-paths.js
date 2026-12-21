import { STAFF_LOGIN_PATH } from "./staff-paths";

/** Prefijos que el middleware deja pasar sin sesión. */
export const PUBLIC_ROUTE_PREFIXES = [
  "/",
  "/about",
  "/contact",
  "/food",
  "/blog",
  "/dish",
  "/privacy",
  "/terms",
  "/cookies",
  "/legal",
  "/sign-in",
  "/sign-up",
  STAFF_LOGIN_PATH,
];

/** Partes de la web pública que el personal sí puede abrir (para ver cómo la ve el cliente). */
export const STAFF_PREVIEW_PREFIXES = ["/blog"];

export function isStaffPreviewPath(pathname) {
  return STAFF_PREVIEW_PREFIXES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

/** Rutas a comprobar en smoke (páginas concretas, no prefijos como /dish). */
export const PUBLIC_SMOKE_PATHS = [
  "/",
  "/food",
  "/blog",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/cookies",
  "/legal",
  "/sign-in",
  "/sign-up",
  STAFF_LOGIN_PATH,
];

export function isPublicPath(pathname) {
  return PUBLIC_ROUTE_PREFIXES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}
