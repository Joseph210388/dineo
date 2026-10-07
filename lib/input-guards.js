const DEFAULT_SUPABASE_HOST = "tpyygppuszvhpupnvmxp.supabase.co";

function supabaseHostname() {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
  try {
    return raw ? new URL(raw).hostname : DEFAULT_SUPABASE_HOST;
  } catch {
    return DEFAULT_SUPABASE_HOST;
  }
}

/** Texto acotado: evita payloads enormes en nombre/descripcion/blog. */
export function clampText(value, maxLength) {
  return String(value ?? "")
    .trim()
    .slice(0, maxLength);
}

/** Solo http(s); bloquea javascript:, data:, etc. */
export function isSafeHttpUrl(value) {
  try {
    const url = new URL(String(value || "").trim());
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Imágenes de platos/blog: preferimos Storage del proyecto.
 * Se admite http(s) genérico solo si el host es el de Supabase (evita XSS via javascript:).
 */
export function isAllowedImageUrl(value) {
  if (!isSafeHttpUrl(value)) {
    return false;
  }

  try {
    const url = new URL(String(value).trim());
    const host = url.hostname.toLowerCase();
    const allowed = supabaseHostname().toLowerCase();
    if (host === allowed) {
      return url.pathname.includes("/storage/");
    }
    // URLs legacy o externas conocidas del local: solo https
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export function assertPositiveNumber(value, { min = 0, max = 1_000_000 } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) {
    return null;
  }
  return n;
}
