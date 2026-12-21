"use server";

import { revalidatePath } from "next/cache";
import { sql } from "../db";
import { requireStaff } from "../auth";

const MAX_URL_LENGTH = 600;

// 42P01 = la tabla no existe: pasa mientras no se aplique la migración del historial. No es un fallo, no se avisa.
function isMissingTableError(error) {
  return error?.code === "42P01" || /does not exist/i.test(String(error?.message || ""));
}

function toPercent(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new Error("Posición no válida");
  }
  // Se guarda con 2 decimales y siempre dentro del plano
  return Math.round(Math.min(100, Math.max(0, number)) * 100) / 100;
}

/** URL pública de la imagen del plano (o null si no se subió ninguna). */
export async function getFloorPlanUrl() {
  const [row] = await sql`select floor_plan_url from restaurant_settings where id = 1 limit 1`;
  return row?.floor_plan_url || null;
}

function mapLayoutTable(row) {
  return {
    id: String(row.id),
    number: Number(row.number),
    capacity: Number(row.capacity),
    zone: row.zone || "salon",
    x: row.pos_x == null ? null : Number(row.pos_x),
    y: row.pos_y == null ? null : Number(row.pos_y),
  };
}

// Plano vigente ahora mismo: imagen + mesas activas con su posición
async function loadCurrentLayout() {
  const [planUrl, rows] = await Promise.all([
    getFloorPlanUrl(),
    sql`
      select id, number, capacity, zone, pos_x, pos_y
      from restaurant_tables
      where is_active = true and deleted = false
      order by sort_order asc, number asc
    `,
  ]);
  return { planUrl, tables: rows.map(mapLayoutTable) };
}

/** Datos del editor: imagen de fondo y mesas con su posición actual (null = sin colocar). */
export async function getFloorPlanEditorData() {
  await requireStaff();
  return loadCurrentLayout();
}

/**
 * Plano que tenía el local en una fecha: la última versión guardada hasta el final de ese día.
 * Si la fecha es anterior a la primera versión, se usa la más antigua que existe.
 * Si todavía no hay historial (o falla), devuelve el plano actual, así nada se rompe.
 */
export async function getFloorPlanForDate(dateText) {
  await requireStaff();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(String(dateText)) ? String(dateText) : null;

  if (day) {
    try {
      let [version] = await sql`
        select created_at, plan_url, tables
        from floor_plan_versions
        where created_at < ((${day}::date + 1)::timestamp at time zone 'Europe/Madrid')
        order by created_at desc
        limit 1
      `;
      let earliestFallback = false;
      if (!version) {
        [version] = await sql`
          select created_at, plan_url, tables from floor_plan_versions order by created_at asc limit 1
        `;
        earliestFallback = Boolean(version);
      }
      if (version) {
        return {
          fromHistory: true,
          earliestFallback,
          savedAt: new Date(version.created_at).toISOString(),
          planUrl: version.plan_url || null,
          tables: Array.isArray(version.tables) ? version.tables : [],
        };
      }
    } catch (error) {
      // Si la migración del historial aún no se aplicó, seguimos con el plano actual sin ruido
      if (!isMissingTableError(error)) {
        console.error("Historial del plano no disponible:", error.message);
      }
    }
  }

  const current = await loadCurrentLayout();
  return { fromHistory: false, earliestFallback: false, savedAt: null, ...current };
}

// Añade una versión al historial solo si algo cambió respecto a la última
async function recordFloorPlanVersion() {
  try {
    const layout = await loadCurrentLayout();
    const [latest] = await sql`select plan_url, tables from floor_plan_versions order by created_at desc limit 1`;
    const sameAsLatest =
      latest &&
      (latest.plan_url || null) === (layout.planUrl || null) &&
      JSON.stringify(latest.tables) === JSON.stringify(layout.tables);
    if (!sameAsLatest) {
      await sql`
        insert into floor_plan_versions (plan_url, tables)
        values (${layout.planUrl}, ${JSON.stringify(layout.tables)}::text::jsonb)
      `;
    }
  } catch (error) {
    // El plano ya se guardó; que falle el historial no debe tirar el guardado
    if (!isMissingTableError(error)) {
      console.error("No se pudo guardar la versión del plano:", error.message);
    }
  }
}

/**
 * Guarda la imagen del plano y la posición de todas las mesas de una vez.
 * positions: [{ id, x, y }] con x/y en % (0–100) o null si la mesa queda sin colocar.
 */
export async function saveFloorPlanAction({ planUrl, positions }) {
  try {
    await requireStaff();

    const cleanUrl = planUrl ? String(planUrl).trim().slice(0, MAX_URL_LENGTH) : null;
    // Vale una URL https (Storage) o un archivo estático del propio proyecto (p. ej. /demo/plano.png)
    const isValidUrl = !cleanUrl || /^https:\/\//i.test(cleanUrl) || /^\/(?!\/)[\w\-./]+$/.test(cleanUrl);
    if (!isValidUrl) {
      return { ok: false, message: "La imagen del plano no es válida" };
    }

    const list = Array.isArray(positions) ? positions.slice(0, 200) : [];
    const rows = list.map((item) => ({ id: Number(item.id), x: toPercent(item.x), y: toPercent(item.y) }));
    if (rows.some((row) => !Number.isInteger(row.id))) {
      return { ok: false, message: "Alguna mesa no es válida" };
    }

    // Una sola consulta para todas las mesas. Va como JSON porque el cliente de BD no
    // serializa bien los arrays de parámetros (daba «malformed array literal»).
    if (rows.length) {
      await sql`
        update restaurant_tables as target
        set pos_x = incoming.x, pos_y = incoming.y
        from jsonb_to_recordset(${JSON.stringify(rows)}::text::jsonb) as incoming(id bigint, x numeric, y numeric)
        where target.id = incoming.id
      `;
    }

    await sql`update restaurant_settings set floor_plan_url = ${cleanUrl}, updated_at = now() where id = 1`;

    await recordFloorPlanVersion();

    revalidatePath("/staff/reservations");
    return { ok: true };
  } catch (error) {
    console.error("Guardar plano del local:", error);
    return { ok: false, message: "No se pudo guardar el plano. Inténtalo de nuevo." };
  }
}
