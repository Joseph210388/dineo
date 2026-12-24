// Fechas AAAA-MM-DD compartidas por el selector (navegador) y el Resumen (servidor).
import { normalizeDateText } from "./reservation-date";

const pad = (number) => String(number).padStart(2, "0");

// Se arma el texto a mano (no con toISOString) para que la zona horaria no corra el día
export const toIso = (year, month, day) => `${year}-${pad(month + 1)}-${pad(day)}`;

// "Hoy" según el reloj del local, no el del navegador ni el del servidor
export function getTodayIso() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
}

export function parseIso(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return { year, month: month - 1, day };
}

export function addDays(iso, amount) {
  const { year, month, day } = parseIso(iso);
  const date = new Date(Date.UTC(year, month, day + amount));
  return toIso(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function getDashboardPresets(today) {
  const { year, month } = parseIso(today);
  // Las semanas empiezan en lunes
  const monday = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
  const endPrevMonth = addDays(toIso(year, month, 1), -1);
  const prev = parseIso(endPrevMonth);
  return [
    { label: "Hoy", from: today, to: today },
    { label: "Esta semana", from: monday, to: today },
    { label: "Semana pasada", from: addDays(monday, -7), to: addDays(monday, -1) },
    { label: "Últimos 30 días", from: addDays(today, -29), to: today },
    { label: "Este mes", from: toIso(year, month, 1), to: today },
    { label: "Mes anterior", from: toIso(prev.year, prev.month, 1), to: endPrevMonth },
    { label: "Este año", from: toIso(year, 0, 1), to: today },
    { label: "Año pasado", from: toIso(year - 1, 0, 1), to: toIso(year - 1, 11, 31) },
    // Incluye las reservas futuras; la gráfica se recorta a los meses con datos
    { label: "Todo", from: "2000-01-01", to: "2100-12-31", summary: "Todo el histórico" },
  ];
}

/** Rango pedido por la URL ya validado; sin fechas válidas, los últimos 30 días. */
export function resolveDateRange({ from, to } = {}) {
  const start = normalizeDateText(from);
  const end = normalizeDateText(to);
  if (!start || !end) {
    const today = getTodayIso();
    return { from: addDays(today, -29), to: today };
  }
  return start <= end ? { from: start, to: end } : { from: end, to: start };
}
