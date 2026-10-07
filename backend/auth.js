"use server";

import { cache } from "react";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";
import { sql } from "./db";
import { SESSION_COOKIE, getSessionSecretKey, isStaffRole, readSessionFromToken } from "./session-token";
import { assertRateLimit } from "../lib/rate-limit";
import { clampText } from "../lib/input-guards";

const SESSION_DAYS = 7;

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function toPublicUser(row) {
  if (!row) {
    return null;
  }

  return {
    id: String(row.id),
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    photo: row.photo_url,
    role: row.role,
  };
}

async function writeSessionCookie(token) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

async function createSession(user) {
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  const [session] = await sql`
    insert into sessions (user_id, token_hash, expires_at)
    values (${user.id}, ${tokenHash}, ${expiresAt.toISOString()})
    returning id
  `;

  const jwt = await new SignJWT({ sid: String(session.id), role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.id))
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(getSessionSecretKey());

  await writeSessionCookie(jwt);
}

export async function getSessionPayload() {
  const store = await cookies();
  return readSessionFromToken(store.get(SESSION_COOKIE)?.value);
}

export const getCurrentUser = cache(async function getCurrentUser() {
  const payload = await getSessionPayload();
  if (!payload?.sub || !payload.sid) {
    return null;
  }

  const [row] = await sql`
    select users.id, users.email, users.first_name, users.last_name, users.photo_url, users.role
    from users
    inner join sessions on sessions.user_id = users.id
    where users.id = ${payload.sub}
      and sessions.id = ${payload.sid}
      and sessions.expires_at > now()
      and users.is_active = true
    limit 1
  `;

  return toPublicUser(row);
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Debes iniciar sesion");
  }
  return user;
}

export async function requireCustomer() {
  const user = await requireUser();
  if (isStaffRole(user.role)) {
    throw new Error("El personal reserva desde el panel, no desde la web del restaurante");
  }
  return user;
}

export async function registerUser({ email, password, firstName, lastName }) {
  const cleanEmail = clampText(email, 254).toLowerCase();
  const cleanFirst = clampText(firstName, 80);
  const cleanLast = clampText(lastName, 80);
  assertRateLimit(`register:${cleanEmail || "unknown"}`, { limit: 5, windowMs: 15 * 60_000 });

  if (!cleanEmail.includes("@") || String(password || "").length < 8 || !cleanFirst || !cleanLast) {
    throw new Error("Revisa email, nombre y una contrasena de al menos 8 caracteres");
  }

  const [existing] = await sql`select id from users where email = ${cleanEmail} limit 1`;
  if (existing) {
    throw new Error("Ese email ya esta registrado");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [user] = await sql`
    insert into users (email, password_hash, first_name, last_name)
    values (${cleanEmail}, ${passwordHash}, ${cleanFirst}, ${cleanLast})
    returning id, email, first_name, last_name, photo_url, role
  `;

  await sql`insert into carts (user_id) values (${user.id})`;
  await createSession(user);
  return toPublicUser(user);
}

async function authenticateUser({ email, password }) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const [user] = await sql`
    select id, email, password_hash, first_name, last_name, photo_url, role, is_active
    from users
    where email = ${cleanEmail}
    limit 1
  `;

  if (!user || !user.is_active) {
    throw new Error("Email o contrasena no validos");
  }

  const matches = await bcrypt.compare(password, user.password_hash);
  if (!matches) {
    throw new Error("Email o contrasena no validos");
  }

  return user;
}

export async function loginUser({ email, password }) {
  const cleanEmail = clampText(email, 254).toLowerCase();
  assertRateLimit(`login:${cleanEmail || "unknown"}`, { limit: 12, windowMs: 15 * 60_000 });
  const user = await authenticateUser({ email: cleanEmail, password });
  if (isStaffRole(user.role)) {
    throw new Error("Esta cuenta es del personal. Entra por Acceso personal.");
  }
  await createSession(user);
  return toPublicUser(user);
}

export async function loginStaffUser({ email, password }) {
  const cleanEmail = clampText(email, 254).toLowerCase();
  assertRateLimit(`staff-login:${cleanEmail || "unknown"}`, { limit: 12, windowMs: 15 * 60_000 });
  const user = await authenticateUser({ email: cleanEmail, password });
  if (!isStaffRole(user.role)) {
    throw new Error("Esta entrada es solo para el personal de Taipei");
  }
  await createSession(user);
  return toPublicUser(user);
}

export async function requireStaff() {
  const user = await requireUser();
  if (!isStaffRole(user.role)) {
    throw new Error("No tienes acceso al area de personal");
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireStaff();
  if (user.role !== "admin") {
    throw new Error("Solo administracion puede hacer esto");
  }
  return user;
}

export async function logoutUser() {
  const payload = await getSessionPayload();
  if (payload?.sid) {
    await sql`delete from sessions where id = ${payload.sid}`;
  }

  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** Actualiza nombre, email y/o foto del cliente logueado. */
export async function updateCustomerProfile({ firstName, lastName, email, photoUrl }) {
  const user = await requireCustomer();
  const cleanFirst = String(firstName || "").trim();
  const cleanLast = String(lastName || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();
  const nextPhoto =
    photoUrl === undefined ? undefined : photoUrl === null || photoUrl === "" ? null : String(photoUrl);

  if (!cleanFirst || !cleanLast) {
    throw new Error("El nombre y el apellido son obligatorios");
  }
  if (!cleanEmail.includes("@")) {
    throw new Error("Revisa el correo electrónico");
  }

  if (cleanEmail !== user.email) {
    const [taken] = await sql`
      select id from users where email = ${cleanEmail} and id <> ${user.id} limit 1
    `;
    if (taken) {
      throw new Error("Ese email ya está en uso");
    }
  }

  const [row] =
    nextPhoto === undefined
      ? await sql`
          update users
          set first_name = ${cleanFirst},
              last_name = ${cleanLast},
              email = ${cleanEmail}
          where id = ${user.id}
          returning id, email, first_name, last_name, photo_url, role
        `
      : await sql`
          update users
          set first_name = ${cleanFirst},
              last_name = ${cleanLast},
              email = ${cleanEmail},
              photo_url = ${nextPhoto}
          where id = ${user.id}
          returning id, email, first_name, last_name, photo_url, role
        `;

  return toPublicUser(row);
}

/** Cambia la contraseña tras comprobar la actual. */
export async function changeCustomerPassword({ currentPassword, newPassword }) {
  const user = await requireCustomer();
  const current = String(currentPassword || "");
  const next = String(newPassword || "");

  if (next.length < 8) {
    throw new Error("La nueva contraseña debe tener al menos 8 caracteres");
  }

  const [row] = await sql`
    select password_hash from users where id = ${user.id} limit 1
  `;
  if (!row) {
    throw new Error("Usuario no encontrado");
  }

  const matches = await bcrypt.compare(current, row.password_hash);
  if (!matches) {
    throw new Error("La contraseña actual no es correcta");
  }

  const passwordHash = await bcrypt.hash(next, 12);
  await sql`update users set password_hash = ${passwordHash} where id = ${user.id}`;
  return { ok: true };
}

/** Desactiva la cuenta del cliente y cierra todas sus sesiones. */
export async function deleteCustomerAccount({ password }) {
  const user = await requireCustomer();
  const [row] = await sql`
    select password_hash from users where id = ${user.id} limit 1
  `;
  if (!row) {
    throw new Error("Usuario no encontrado");
  }

  const matches = await bcrypt.compare(String(password || ""), row.password_hash);
  if (!matches) {
    throw new Error("Contraseña incorrecta");
  }

  await sql`update users set is_active = false where id = ${user.id}`;
  await sql`delete from sessions where user_id = ${user.id}`;

  const store = await cookies();
  store.delete(SESSION_COOKIE);
  return { ok: true };
}
