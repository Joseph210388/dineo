import fs from "node:fs";
import dns from "node:dns";
import postgres from "postgres";

dns.setDefaultResultOrder("ipv4first");

const env = fs.readFileSync(".env.local", "utf8");
const raw = env
  .match(/^DATABASE_URL=(.+)$/m)?.[1]
  ?.trim()
  .replace(/^['"]|['"]$/g, "");

if (!raw) {
  console.log("NO_URL");
  process.exit(1);
}

const parsed = new URL(raw);
const ref = parsed.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/i)?.[1];
console.log("direct_host", parsed.hostname);
console.log("has_ref", Boolean(ref));

async function probe(name, url) {
  const sql = postgres(url, {
    ssl: "require",
    max: 1,
    connect_timeout: 8,
    prepare: false,
  });
  try {
    const rows = await sql`select 1::int as ok`;
    console.log(name, "OK", rows[0].ok);
  } catch (error) {
    const msg = String(error.message || error).replace(/\s+/g, " ").slice(0, 140);
    console.log(name, "FAIL", error.code || "NOCODE", msg);
  } finally {
    await sql.end({ timeout: 1 }).catch(() => {});
  }
}

await probe("direct", raw);

if (ref) {
  const pooler = new URL(raw);
  pooler.hostname = "aws-1-eu-west-1.pooler.supabase.com";
  pooler.port = "6543";
  pooler.username = `postgres.${ref}`;
  pooler.searchParams.set("sslmode", "require");
  await probe("pooler", pooler.toString());
}
