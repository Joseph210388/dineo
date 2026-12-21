// Validación de fechas AAAA-MM-DD compartida entre el selector (navegador) y el servidor.
// Una fecha vale si existe en el calendario y cae en un rango razonable para un restaurante.
const DATE_TEXT_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

/** Devuelve la fecha si es válida, o "" si no (formato raro, 30 de febrero, año 0002, etc.). */
export function normalizeDateText(value) {
  const text = String(value || "").trim();
  if (!DATE_TEXT_PATTERN.test(text)) {
    return "";
  }
  const year = Number(text.slice(0, 4));
  if (year < MIN_YEAR || year > MAX_YEAR) {
    return "";
  }
  // Si JS "corrige" la fecha (p. ej. 30 feb → 2 mar), no era una fecha real
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text ? text : "";
}
