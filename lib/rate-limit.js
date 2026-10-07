/**
 * Contador en memoria por instancia serverless.
 * No sustituye un WAF, pero frena spam de login / altas de platos.
 */
const buckets = new Map();

export function assertRateLimit(key, { limit = 10, windowMs = 60_000 } = {}) {
  const now = Date.now();
  let entry = buckets.get(key);

  if (!entry || now - entry.start > windowMs) {
    entry = { start: now, count: 0 };
    buckets.set(key, entry);
  }

  entry.count += 1;

  if (entry.count > limit) {
    const err = new Error("Demasiados intentos. Espera un minuto e inténtalo de nuevo.");
    err.code = "RATE_LIMITED";
    throw err;
  }
}
