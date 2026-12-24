// Lectura del plano del local. Sin "use server" a propósito: no es una acción que el navegador pueda llamar,
// cada página comprueba el permiso antes de usarla (panel: personal; ficha del cliente: su propia reserva).
import { sql } from "./db";

// 42P01 = la tabla no existe: pasa mientras no se aplique la migración del historial. No es un fallo, no se avisa.
export function isMissingTableError(error) {
  return error?.code === "42P01" || /does not exist/i.test(String(error?.message || ""));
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
export async function loadCurrentLayout() {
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

/**
 * Plano que tenía el local en una fecha: la última versión guardada hasta el final de ese día.
 * Si la fecha es anterior a la primera versión, se usa la más antigua que existe.
 * Si todavía no hay historial (o falla), devuelve el plano actual, así nada se rompe.
 */
export async function loadFloorPlanForDate(dateText) {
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
