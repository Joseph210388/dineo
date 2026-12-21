/** Datos de contacto y marca usados en footer, legales y contacto. */
export const SITE = {
  name: "Taipei",
  tagline: "Cocina peruana en Asturias. Lima, los Andes y el Pacífico en una misma mesa.",
  since: 1990,
  address: "C/ del Ceviche 12, bajo",
  city: "33201 Gijón, Asturias",
  phone: "985 000 123",
  mobile: "600 000 123",
  // .example es un dominio reservado: este correo no puede existir en la realidad
  email: "hola@taipei.example",
  mapsUrl: "https://maps.google.com/?q=Gij%C3%B3n+Asturias",
  /** Horario orientativo para el cliente (demo) */
  hours: "Mar–Dom · 12:00 – 23:30",
};

/** Datos legales inventados: la web es una demo y el local no existe. */
export const LEGAL_ENTITY = {
  companyName: "Taipei Gastronomía Demo, S.L.",
  taxId: "B-00000000",
  registry: "Registro Mercantil de Asturias (dato ficticio)",
};

/** Texto que deja claro en cada página legal que todo es de muestra. */
export const DEMO_NOTICE =
  "Este sitio es una demostración para un portfolio. El restaurante, su dirección, el teléfono, el correo y la razón social son ficticios.";

export function siteContactLine() {
  return `${SITE.email} · ${SITE.address} · Tel. ${SITE.phone}`;
}

export function siteSinceAddress() {
  return `Desde ${SITE.since} · ${SITE.address}`;
}
