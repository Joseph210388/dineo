"use server";

import { revalidatePath } from "next/cache";
import { sql } from "../db";
import { requireStaff } from "../auth";
import { isMissingTableError, loadCurrentLayout, loadFloorPlanForDate } from "../floor-plan-data";

const MAX_URL_LENGTH = 600;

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

/** Datos del editor: imagen de fondo y mesas con su posición actual (null = sin colocar). */
export async function getFloorPlanEditorData() {
  await requireStaff();
  return loadCurrentLayout();
}

/** Plano de una fecha para el panel (solo personal). */
export async function getFloorPlanForDate(dateText) {
  await requireStaff();
  return loadFloorPlanForDate(dateText);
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
