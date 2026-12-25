// Reglas de negocio de las reservas. Solo servidor.
// Una reserva de un día ANTERIOR a hoy es histórico: no se edita, no se borra y no se crean nuevas en el pasado,
// para que los datos no se puedan alterar a posteriori. La fecha "de hoy" se calcula con la hora del local.
import { sql } from "./db";
import { normalizeDateText } from "../lib/reservation-date";

export const PAST_RESERVATION_MESSAGE =
  "Las reservas de fechas pasadas no se pueden modificar. Son histórico.";
export const TABLE_TAKEN_MESSAGE =
  "Alguien acaba de reservar esa mesa en esa franja. Elige otra mesa u otra hora.";
export const PAST_DATE_MESSAGE = "No se pueden crear ni mover reservas a una fecha pasada.";

/** ¿Esa fecha (AAAA-MM-DD) es anterior a hoy en el local? Una fecha mal escrita se trata como pasada (más seguro). */
export async function isPastDate(dateText) {
  const text = normalizeDateText(dateText);
  if (!text) {
    return true;
  }
  const [row] = await sql`
    select (${text}::date < (now() at time zone 'Europe/Madrid')::date) as is_past
  `;
  return Boolean(row?.is_past);
}

/** ¿La reserva ya es histórico? Si no existe devuelve null para que quien llama decida el mensaje. */
export async function isReservationPast(id) {
  const [row] = await sql`
    select (reservation_date < (now() at time zone 'Europe/Madrid')::date) as is_past
    from reservations
    where id = ${Number(id)}
    limit 1
  `;
  return row ? Boolean(row.is_past) : null;
}

// La base rechaza solapes (disparador reservations_no_double_booking) aunque la comprobación previa pasara.
// Ese rechazo se convierte en null para avisar al usuario; cualquier otro error sigue su curso.
export function nullIfTableTaken(error) {
  if (error?.code === "23P01") {
    return null;
  }
  throw error;
}
