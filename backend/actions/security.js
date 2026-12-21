"use server";

import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { sql } from "../db";
import { getSessionPayload, requireStaff } from "../auth";
import { getSessionSecretKey } from "../session-token";
import { assertRateLimit } from "../../lib/rate-limit";
import { MailNotConfiguredError, sendEmail } from "../../lib/mailer";

const CODE_TTL = "15m";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function failure(error) {
  const known = error instanceof MailNotConfiguredError || error?.code === "RATE_LIMITED" || error?.expose;
  return { ok: false, message: known ? error.message : "No se pudo completar la operación" };
}

function userError(message) {
  const error = new Error(message);
  error.expose = true;
  return error;
}

function maskEmail(email) {
  const [name, domain] = String(email).split("@");
  return `${name.slice(0, 2)}${"•".repeat(Math.max(1, name.length - 2))}@${domain}`;
}

// El código no se guarda en ninguna tabla: viaja en un token firmado solo como hash (HMAC)
function hashCode(code, tokenId) {
  return createHmac("sha256", getSessionSecretKey()).update(`${tokenId}:${code}`).digest("hex");
}

function codesMatch(code, tokenId, expectedHash) {
  const received = Buffer.from(hashCode(String(code || "").trim(), tokenId), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

async function issueStepToken({ userId, oldEmail, newEmail, stage, code }) {
  const tokenId = randomUUID();
  return new SignJWT({
    purpose: "email-change",
    uid: String(userId),
    oldEmail,
    newEmail,
    stage,
    ch: hashCode(code, tokenId),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(tokenId)
    .setExpirationTime(CODE_TTL)
    .sign(getSessionSecretKey());
}

async function readStepToken(token, stage, userId) {
  let payload;
  try {
    ({ payload } = await jwtVerify(String(token || ""), getSessionSecretKey()));
  } catch {
    throw userError("El código ha caducado. Empieza el cambio de nuevo.");
  }
  if (payload.purpose !== "email-change" || payload.stage !== stage || payload.uid !== String(userId)) {
    throw userError("La solicitud no es válida. Empieza el cambio de nuevo.");
  }
  return payload;
}

function generateCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** Contraseña: pide la actual, guarda la nueva y cierra las demás sesiones abiertas. */
export async function changeStaffPasswordAction({ currentPassword, newPassword }) {
  try {
    const staff = await requireStaff();
    assertRateLimit(`staff-password:${staff.id}`, { limit: 5, windowMs: 15 * 60_000 });

    const current = String(currentPassword || "");
    const next = String(newPassword || "");
    if (next.length < 8) {
      throw userError("La nueva contraseña debe tener al menos 8 caracteres");
    }
    if (next === current) {
      throw userError("La nueva contraseña debe ser distinta de la actual");
    }

    const [row] = await sql`select password_hash from users where id = ${staff.id} limit 1`;
    if (!row || !(await bcrypt.compare(current, row.password_hash))) {
      throw userError("La contraseña actual no es correcta");
    }

    const passwordHash = await bcrypt.hash(next, 12);
    await sql`update users set password_hash = ${passwordHash} where id = ${staff.id}`;

    // Si alguien más tenía la sesión abierta, deja de valer; esta se mantiene
    const session = await getSessionPayload();
    if (session?.sid) {
      await sql`delete from sessions where user_id = ${staff.id} and id <> ${session.sid}`;
    }
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

/** Paso 1: comprueba la contraseña y envía un código al correo ACTUAL. */
export async function requestEmailChangeAction({ newEmail, currentPassword }) {
  try {
    const staff = await requireStaff();
    assertRateLimit(`staff-email-start:${staff.id}`, { limit: 5, windowMs: 15 * 60_000 });

    const email = String(newEmail || "").trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email) || email.length > 254) {
      throw userError("Revisa el correo nuevo");
    }
    if (email === staff.email.toLowerCase()) {
      throw userError("El correo nuevo es igual al actual");
    }

    const [row] = await sql`select password_hash from users where id = ${staff.id} limit 1`;
    if (!row || !(await bcrypt.compare(String(currentPassword || ""), row.password_hash))) {
      throw userError("La contraseña no es correcta");
    }

    const [taken] = await sql`select id from users where email = ${email} and id <> ${staff.id} limit 1`;
    if (taken) {
      throw userError("Ese correo ya está en uso");
    }

    const code = generateCode();
    await sendEmail({
      to: staff.email,
      subject: "Código para cambiar tu correo",
      text: `Tu código de verificación es ${code}.\n\nSi no has pedido cambiar tu correo, ignora este mensaje y cambia tu contraseña.\nCaduca en 15 minutos.`,
    });

    const token = await issueStepToken({
      userId: staff.id,
      oldEmail: staff.email,
      newEmail: email,
      stage: "current",
      code,
    });
    return { ok: true, token, sentTo: maskEmail(staff.email) };
  } catch (error) {
    return failure(error);
  }
}

/** Paso 2: valida el código del correo actual y envía otro al correo NUEVO. */
export async function verifyCurrentEmailCodeAction({ token, code }) {
  try {
    const staff = await requireStaff();
    assertRateLimit(`staff-email-code:${staff.id}`, { limit: 8, windowMs: 15 * 60_000 });

    const payload = await readStepToken(token, "current", staff.id);
    if (!codesMatch(code, payload.jti, payload.ch)) {
      throw userError("El código no es correcto");
    }

    const newCode = generateCode();
    await sendEmail({
      to: payload.newEmail,
      subject: "Confirma tu nuevo correo",
      text: `Tu código para confirmar este correo es ${newCode}.\nCaduca en 15 minutos.`,
    });

    const nextToken = await issueStepToken({
      userId: staff.id,
      oldEmail: payload.oldEmail,
      newEmail: payload.newEmail,
      stage: "new",
      code: newCode,
    });
    return { ok: true, token: nextToken, sentTo: maskEmail(payload.newEmail) };
  } catch (error) {
    return failure(error);
  }
}

/** Paso 3: valida el código del correo nuevo y, solo entonces, cambia el correo de la cuenta. */
export async function confirmNewEmailCodeAction({ token, code }) {
  try {
    const staff = await requireStaff();
    assertRateLimit(`staff-email-code:${staff.id}`, { limit: 8, windowMs: 15 * 60_000 });

    const payload = await readStepToken(token, "new", staff.id);
    if (!codesMatch(code, payload.jti, payload.ch)) {
      throw userError("El código no es correcto");
    }
    // Si el correo ya cambió desde que se pidió, este token no sirve (evita repetirlo)
    if (staff.email.toLowerCase() !== String(payload.oldEmail).toLowerCase()) {
      throw userError("La solicitud ya no es válida. Empieza el cambio de nuevo.");
    }

    const [taken] = await sql`select id from users where email = ${payload.newEmail} and id <> ${staff.id} limit 1`;
    if (taken) {
      throw userError("Ese correo ya está en uso");
    }
    await sql`update users set email = ${payload.newEmail} where id = ${staff.id}`;

    // Aviso al correo anterior: si no fuiste tú, así te enteras. Si falla el envío, el cambio ya está hecho.
    sendEmail({
      to: payload.oldEmail,
      subject: "Tu correo ha cambiado",
      text: `El correo de tu cuenta ahora es ${payload.newEmail}. Si no has sido tú, contacta con el administrador.`,
    }).catch((error) => console.error("Aviso de cambio de correo:", error));

    return { ok: true, email: payload.newEmail };
  } catch (error) {
    return failure(error);
  }
}
