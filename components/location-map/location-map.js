import { SITE } from "../../lib/site-info";

/** Mapa de Google incrustado con la ubicación del restaurante. */
export default function LocationMap({ className = "" }) {
  return (
    <iframe
      // La misma dirección que «Cómo llegar», en su versión para incrustar
      src={`${SITE.mapsUrl}&output=embed`}
      title={`Mapa con la ubicación de ${SITE.name}`}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      className={`block w-full rounded-xl border border-stone-200 bg-stone-100 ${className}`}
    />
  );
}
