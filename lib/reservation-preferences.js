/** Preferencias de mesa y dietética (opciones rápidas + nota libre). */

export const TABLE_TYPES = [
  {
    id: "salon",
    label: "Salón",
    hint: "Luz cálida, zona tranquila",
  },
  {
    id: "ventana",
    label: "Ventana",
    hint: "Más luz natural",
  },
  {
    id: "reservada",
    label: "Reservada",
    hint: "Más íntima",
  },
  {
    id: "barra",
    label: "Barra",
    hint: "Ágil e informal",
  },
];

export const DIETARY_OPTIONS = [
  { id: "none", label: "Ninguna", hint: "Sin alergias" },
  { id: "gluten", label: "Sin gluten", hint: "Adaptamos si podemos" },
  { id: "lactosa", label: "Sin lactosa", hint: "Salsas y postres" },
  { id: "marisco", label: "Sin marisco", hint: "Incluye crustáceos" },
  { id: "frutos_secos", label: "Sin frutos secos", hint: "Evitamos trazas" },
];

export const DEFAULT_TABLE_TYPE = "salon";
export const DEFAULT_DIETARY = "none";

export function isTableType(value) {
  return TABLE_TYPES.some((item) => item.id === value);
}

export function tableTypeLabel(value) {
  return TABLE_TYPES.find((item) => item.id === value)?.label || "Salón";
}

export function tableTypeDescription(value) {
  return TABLE_TYPES.find((item) => item.id === value)?.hint || "";
}

// Las que se pueden combinar: «Ninguna» es la ausencia de selección
export const DIETARY_CHOICES = DIETARY_OPTIONS.filter((item) => item.id !== DEFAULT_DIETARY);

// Varias preferencias se guardan en el mismo campo de texto, separadas por comas
export function parseDietary(value) {
  const ids = String(value || "").split(",");
  return DIETARY_CHOICES.filter((item) => ids.includes(item.id)).map((item) => item.id);
}

export function serializeDietary(ids) {
  return parseDietary(ids.join(",")).join(",") || DEFAULT_DIETARY;
}

export function dietaryLabel(value) {
  // Compatibilidad con reservas antiguas con "otra"
  if (value === "otra") {
    return "Otra indicación";
  }
  const ids = parseDietary(value);
  const labels = DIETARY_CHOICES.filter((item) => ids.includes(item.id)).map((item) => item.label);
  return labels.join(", ") || "Ninguna";
}

export function dietaryDescription(value) {
  if (value === "otra") {
    return "Ver nota para cocina";
  }
  const ids = parseDietary(value);
  const selected = ids.length ? ids : [DEFAULT_DIETARY];
  return DIETARY_OPTIONS.filter((item) => selected.includes(item.id))
    .map((item) => item.hint)
    .join(" · ");
}
