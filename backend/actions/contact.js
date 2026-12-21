"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { sql } from "../db";
import { requireStaff } from "../auth";
import { assertRateLimit } from "../../lib/rate-limit";

const MAX_NAME = 100;
const MAX_EMAIL = 200;
const MAX_MESSAGE = 2000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function mapMessageRow(row) {
  return {
    id: String(row.id),
    createdAt: new Date(row.created_at).toISOString(),
    name: row.name,
    email: row.email,
    message: row.message,
    isRead: row.is_read,
  };
}

// Sin cuenta no hay id de usuario: se limita por IP (cabecera que pone Vercel)
async function getClientKey() {
  const forwarded = (await headers()).get("x-forwarded-for") || "";
  return forwarded.split(",")[0].trim() || "unknown";
}

/** Formulario público de Contacto: guarda el mensaje para que lo vea el personal. */
export async function sendContactMessageAction({ name, email, message, website } = {}) {
  // «website» está oculto para personas: si trae algo es un bot. Respondemos «ok» sin guardar nada
  if (String(website || "").trim()) {
    return { ok: true };
  }

  try {
    assertRateLimit(`contact:${await getClientKey()}`, { limit: 3, windowMs: 10 * 60_000 });
  } catch (error) {
    return { ok: false, error: error.message };
  }

  const cleanName = String(name || "").trim();
  const cleanEmail = String(email || "").trim();
  const cleanMessage = String(message || "").trim();

  if (!cleanName || cleanName.length > MAX_NAME) {
    return { ok: false, error: "Escribe tu nombre (máximo 100 caracteres)." };
  }
  if (!EMAIL_PATTERN.test(cleanEmail) || cleanEmail.length > MAX_EMAIL) {
    return { ok: false, error: "Escribe un correo válido para poder responderte." };
  }
  if (!cleanMessage || cleanMessage.length > MAX_MESSAGE) {
    return { ok: false, error: "Escribe tu mensaje (máximo 2000 caracteres)." };
  }

  try {
    await sql`
      insert into contact_messages (name, email, message)
      values (${cleanName}, ${cleanEmail}, ${cleanMessage})
    `;
  } catch (error) {
    console.error("No se pudo guardar el mensaje de contacto:", error.message);
    return { ok: false, error: "No hemos podido enviar tu mensaje. Inténtalo de nuevo en unos minutos." };
  }

  revalidatePath("/staff/messages");
  return { ok: true };
}

/** Mensajes recibidos, los más nuevos primero. */
export async function listContactMessages() {
  await requireStaff();

  const rows = await sql`
    select id, created_at, name, email, message, is_read
    from contact_messages
    order by created_at desc
    limit 500
  `;

  return rows.map(mapMessageRow);
}

/**
 * Cuántos mensajes sin leer hay (insignia del menú). Si la tabla aún no existe devuelve 0.
 * Se mira antes con to_regclass: consultar una tabla inexistente no rompe nada, pero deja un error en los registros de Supabase.
 */
export async function countUnreadContactMessages() {
  try {
    const [exists] = await sql`select to_regclass('public.contact_messages') is not null as ready`;
    if (!exists?.ready) {
      return 0;
    }
    const [row] = await sql`select count(*)::int as total from contact_messages where is_read = false`;
    return row?.total || 0;
  } catch {
    return 0;
  }
}

export async function setContactMessageReadAction({ id, isRead }) {
  await requireStaff();

  await sql`update contact_messages set is_read = ${Boolean(isRead)} where id = ${String(id)}::bigint`;
  revalidatePath("/staff/messages");
  return { ok: true };
}

export async function deleteContactMessageAction({ id }) {
  await requireStaff();

  await sql`delete from contact_messages where id = ${String(id)}::bigint`;
  revalidatePath("/staff/messages");
  return { ok: true };
}
