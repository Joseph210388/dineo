import { HiOutlineUserGroup } from "react-icons/hi";
import RestaurantMap, { MapTable, hasFloorLayout } from "./restaurant-map";

const ZONE_LABELS = {
  salon: "Salón",
  ventana: "Ventana",
  reservada: "Reservada",
  barra: "Barra",
};

function groupByZone(tables) {
  const groups = new Map();
  for (const table of tables) {
    const zone = table.zone || "salon";
    groups.set(zone, [...(groups.get(zone) || []), table]);
  }
  return [...groups.entries()];
}

/**
 * Plano del local con la mesa de la reserva resaltada.
 * La mesa elegida se distingue por color, borde grueso y la etiqueta «Esta reserva»,
 * para que no dependa solo del color.
 */
export default function TableLocationMap({ tables, selectedTableId, reservedTableNumber = null, planUrl = null, versionNote = null, selectedTag = "Esta reserva" }) {
  const selected = tables.find((table) => table.id === selectedTableId);
  const showMap = hasFloorLayout(tables);

  return (
    <section aria-labelledby="table-map-title" className="rounded-2xl border border-stone-200 bg-cream-light p-4 sm:p-5">
      <h2 id="table-map-title" className="text-base font-semibold text-stone-900">
        Ubicación de la mesa
      </h2>
      <p className="mt-0.5 text-sm text-stone-600" aria-live="polite">
        {selected
          ? `Mesa ${selected.number} · hasta ${selected.capacity} personas · ${ZONE_LABELS[selected.zone] || selected.zone}`
          : reservedTableNumber != null
            ? `Mesa ${reservedTableNumber}: ya no figura en el plano actual del local.`
            : "Esta reserva no tiene una mesa concreta asignada."}
      </p>

      {versionNote ? <p className="mt-1 text-xs text-stone-600">{versionNote}</p> : null}

      {tables.length === 0 ? (
        <p className="mt-6 text-center text-sm text-stone-600">No hay mesas configuradas.</p>
      ) : showMap ? (
        <div className="mt-8">
          <RestaurantMap
            tables={tables}
            planUrl={planUrl}
            renderTable={(table) =>
              table.id === selectedTableId ? (
                <MapTable table={table} tone="selected" tag={selectedTag} ariaLabel={`Mesa ${table.number}, la de esta reserva`} />
              ) : (
                <MapTable table={table} ariaLabel={`Mesa ${table.number}, hasta ${table.capacity} personas`} />
              )
            }
          />
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {groupByZone(tables).map(([zone, zoneTables]) => (
            <div key={zone}>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-600">{ZONE_LABELS[zone] || zone}</h3>
              <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
                {zoneTables.map((table) => {
                  const isSelected = table.id === selectedTableId;
                  return (
                    <li
                      key={table.id}
                      aria-current={isSelected ? "true" : undefined}
                      className={`flex flex-col items-center rounded-xl border px-2 py-2.5 text-center ${
                        isSelected
                          ? "border-2 border-red-800 bg-red-800 text-white shadow-md shadow-red-900/20"
                          : "border-stone-200 bg-cream text-stone-600"
                      }`}
                    >
                      <span className="sr-only">{isSelected ? "Mesa de esta reserva: " : "Mesa "}</span>
                      <span className={`text-xl font-bold tabular-nums ${isSelected ? "text-white" : "text-stone-800"}`}>{table.number}</span>
                      <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium">
                        <HiOutlineUserGroup className="h-3.5 w-3.5" aria-hidden />
                        {table.capacity}
                      </span>
                      {isSelected ? <span className="mt-1 text-xs font-semibold">{selectedTag}</span> : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
