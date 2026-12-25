import dns from "node:dns";
import postgres from "postgres";

// En Vercel el host directo de Supabase sale por IPv6 y el build falla con ENETUNREACH
dns.setDefaultResultOrder("ipv4first");

const globalForDb = globalThis;
// Este proyecto vive en el cluster aws-1, no en aws-0 (tenant/user not found)
const SUPABASE_POOLER_HOST = "aws-1-eu-west-1.pooler.supabase.com";

function connectionUrlForRuntime(rawUrl) {
  // Preferencia explícita si está en env (local o Vercel)
  if (process.env.DATABASE_POOLER_URL) {
    return process.env.DATABASE_POOLER_URL;
  }

  try {
    const parsed = new URL(rawUrl);
    const directHost = parsed.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/i);

    // db.* solo tiene AAAA (IPv6). En Windows/local suele dar ENOTFOUND; el pooler tiene IPv4.
    if (directHost) {
      parsed.hostname = SUPABASE_POOLER_HOST;
      parsed.port = "6543";
      parsed.username = `postgres.${directHost[1]}`;
      parsed.searchParams.set("sslmode", "require");
      return parsed.toString();
    }
  } catch {
    return rawUrl;
  }

  return rawUrl;
}

export function isTransientDbError(error) {
  const code = String(error?.code || "").toUpperCase();
  const message = String(error?.message || error || "").toUpperCase();
  return (
    code === "CONNECT_TIMEOUT" ||
    code === "CONNECTION_CLOSED" ||
    code === "CONNECTION_ENDED" ||
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "57P01" ||
    message.includes("CONNECT_TIMEOUT") ||
    message.includes("CONNECTION CLOSED") ||
    message.includes("CONNECTION_CLOSED") ||
    message.includes("CONNECTION ENDED") ||
    message.includes("CONNECTION_ENDED") ||
    message.includes("ECONNRESET") ||
    message.includes("ETIMEDOUT")
  );
}

function resetSql() {
  const previous = globalForDb.__taipeiSql;
  globalForDb.__taipeiSql = null;
  if (previous?.end) {
    previous.end({ timeout: 1 }).catch(() => {});
  }
}

function createSql() {
  const connectionUrl = process.env.DATABASE_URL;

  // Solo fallamos al usar la base, no al importar el modulo (el build de Vercel importa /staff)
  if (!connectionUrl) {
    throw new Error("DATABASE_URL no esta definida");
  }

  const isServerless = Boolean(process.env.VERCEL);

  const client = postgres(connectionUrlForRuntime(connectionUrl), {
    ssl: "require",
    // En Vercel pocas conexiones en paralelo (Promise.all de 2–3 queries); en local un poco más
    max: isServerless ? 3 : 8,
    idle_timeout: isServerless ? 20 : 20,
    // Evita reutilizar sockets que el pooler ya cerro (en el navegador se veia "Connection closed")
    max_lifetime: isServerless ? 60 * 5 : 0,
    // El limite de la funcion en Hobby es 10s; no podemos gastarlos todos en el handshake
    connect_timeout: 5,
    prepare: false,
    // Sin consultas en cadena por la misma conexión: con el pooler de Supabase se quedan colgadas
    // al superar `max` visitas a la vez. Con 0, sql.begin() deja de funcionar: revisar antes de usarlo.
    max_pipeline: 0,
    fetch_types: false,
    onclose() {
      if (globalForDb.__taipeiSql === client) {
        globalForDb.__taipeiSql = null;
      }
    },
  });

  return client;
}

function getSql() {
  if (!globalForDb.__taipeiSql) {
    globalForDb.__taipeiSql = createSql();
  }

  return globalForDb.__taipeiSql;
}

function isTaggedTemplateCall(args) {
  const first = args[0];
  return Boolean(first && Array.isArray(first.raw));
}

function runQuery(args) {
  return getSql()(...args);
}

async function runQueryWithRetry(args, attemptsLeft = 2) {
  try {
    return await runQuery(args);
  } catch (error) {
    if (!isTransientDbError(error) || attemptsLeft <= 0) {
      throw error;
    }
    resetSql();
    return runQueryWithRetry(args, attemptsLeft - 1);
  }
}

// Proxy: el cliente se crea en la primera consulta, no al cargar el archivo
export const sql = new Proxy(function sqlTag() {}, {
  apply(_target, _thisArg, args) {
    // sql(ids) para un IN no es una consulta etiquetada; si se reintenta como Promise, Carta cae
    if (!isTaggedTemplateCall(args)) {
      return getSql()(...args);
    }

    const result = runQuery(args);

    if (result == null || typeof result.then !== "function") {
      return result;
    }

    return result.catch((error) => {
      if (!isTransientDbError(error)) {
        throw error;
      }
      resetSql();
      return runQueryWithRetry(args, 1);
    });
  },
  get(_target, property) {
    const client = getSql();
    const value = client[property];
    return typeof value === "function" ? value.bind(client) : value;
  },
});
