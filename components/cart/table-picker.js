"use client";

import { useEffect, useId, useState } from "react";
import { HiOutlineMap, HiOutlineUserGroup, HiOutlineViewList } from "react-icons/hi";
import { listTablesForSlot } from "../../backend/actions/tables";
import { formatDurationLabel } from "../../lib/reservation-duration";
import { tableTypeLabel } from "../../lib/reservation-preferences";
import RestaurantMap, { hasFloorLayout, tableChipClass } from "../staff/reservations/restaurant-map";
import ViewToggle from "../view-toggle/view-toggle";

const PICKER_VIEWS = [
  { id: "list", label: "Lista", icon: HiOutlineViewList, alwaysLabel: true },
  { id: "map", label: "Mapa", icon: HiOutlineMap, alwaysLabel: true },
];

/**
 * Selector visual de mesas reales (capacidad + zona al hover).
 * Filtra ocupación según fecha/hora y duración estimada.
 */
export default function TablePicker({
  date,
  time,
  people = 1,
  value = "",
  onChange,
  excludeReservationId = null,
}) {
  const [tables, setTables] = useState([]);
  const [durationMinutes, setDurationMinutes] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hoveredId, setHoveredId] = useState(null);
  const [view, setView] = useState("list");
  const [planUrl, setPlanUrl] = useState(null);
  const [blockedId, setBlockedId] = useState(null);
  const titleId = useId();

  useEffect(() => {
    let alive = true;
    setLoading(true);
    listTablesForSlot({ date, time, people, excludeReservationId })
      .then((result) => {
        if (!alive) return;
        setTables(result.tables || []);
        setPlanUrl(result.planUrl || null);
        setDurationMinutes(result.durationMinutes);
        setSettings(result.settings);
      })
      .catch(() => {
        if (!alive) return;
        setTables([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [date, time, people, excludeReservationId]);

  function selectTable(table) {
    if (!table.available) return;
    onChange?.(table.id, table);
  }

  const selected = tables.find((table) => table.id === value);
  const blocked = tables.find((table) => table.id === blockedId && !table.available);
  const canShowMap = hasFloorLayout(tables);
  const showMap = canShowMap && view === "map";
  // La lista solo ofrece mesas reservables, con la más ajustada primero para no gastar las grandes
  const freeTables = tables
    .filter((table) => table.available)
    .sort((a, b) => a.capacity - b.capacity || a.number - b.number);
  const peopleLabel = `${people} ${Number(people) === 1 ? "persona" : "personas"}`;

  // En el plano el estado no depende solo del color: las no disponibles llevan borde discontinuo
  function renderMapTable(table) {
    const isSelected = value === table.id;
    const tone = isSelected ? "selected" : table.available ? "free" : "busy";
    return (
      <button
        type="button"
        // No se usa «disabled»: al tocarla debe poder explicar por qué no está disponible
        aria-disabled={!table.available}
        onClick={() => {
          setBlockedId(table.available ? null : table.id);
          selectTable(table);
        }}
        aria-pressed={isSelected}
        aria-label={`Mesa ${table.number}, ${table.capacity} personas, ${tableTypeLabel(table.zone)}, ${table.reason || "libre"}`}
        title={`Mesa ${table.number} · ${tableTypeLabel(table.zone)} · ${table.reason || "Libre"}`}
        className={`${tableChipClass(tone, true)} min-h-11 min-w-11 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900 ${
          table.available ? "hover:border-red-800" : "cursor-not-allowed border-dashed opacity-70"
        }`}
      >
        <span className="text-sm font-bold tabular-nums sm:text-base">{table.number}</span>
        <span className="mt-0.5 inline-flex items-center gap-0.5 text-xs font-medium">
          <HiOutlineUserGroup className="h-3 w-3" aria-hidden />
          {table.capacity}
        </span>
      </button>
    );
  }

  return (
    // Grupo con título propio: un <legend> no permite poner los botones en su misma línea
    <div role="group" aria-labelledby={titleId} className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={titleId} className="text-sm font-semibold text-stone-800">Elige mesa</h3>
        {canShowMap ? (
          <ViewToggle value={view} onChange={setView} modes={PICKER_VIEWS} label="Vista de mesas" />
        ) : null}
      </div>
      <p className="mt-1 text-xs text-stone-500">
        {date && time
          ? `Duración estimada ${formatDurationLabel(durationMinutes || 0)} (${settings?.minutesPerPerson || 45} min/persona).`
          : "Selecciona fecha y hora para ver qué mesas están libres."}
      </p>

      {!loading && tables.length > 0 ? (
        <p aria-live="polite" className="mt-1 text-xs font-semibold text-stone-800">
          {freeTables.length === 1 ? "1 mesa disponible" : `${freeTables.length} mesas disponibles`} para {peopleLabel}
        </p>
      ) : null}

      {loading ? (
        <p className="mt-3 text-sm text-stone-500">Cargando mesas…</p>
      ) : tables.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-stone-300 bg-white px-3 py-6 text-center text-sm text-stone-500">
          No hay mesas visibles en el local.
        </p>
      ) : showMap ? (
        <div className="mt-3">
          {/* En móvil el plano se desliza: encogido, las mesas se montarían unas sobre otras */}
          <div className="overflow-x-auto pb-1">
            <div className="min-w-[20rem]">
              <RestaurantMap tables={tables} planUrl={planUrl} renderTable={renderMapTable} />
            </div>
          </div>
          <p className="text-xs text-stone-600 sm:hidden">Desliza para ver todo el plano.</p>
          <p aria-live="polite" className="text-xs font-medium text-red-800">
            {blocked ? `Mesa ${blocked.number}: ${blocked.reason}.` : ""}
          </p>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
            <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-emerald-600/60 bg-emerald-50" aria-hidden />Libre</li>
            <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-dashed border-red-700 bg-red-50" aria-hidden />No disponible</li>
            <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-red-800" aria-hidden />Tu elección</li>
          </ul>
        </div>
      ) : freeTables.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-stone-300 bg-white px-3 py-6 text-center text-sm text-stone-600">
          No queda ninguna mesa para {peopleLabel}. Prueba otra hora, otra fecha o menos comensales.
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {freeTables.map((table) => {
            const isSelected = value === table.id;
            const showTip = hoveredId === table.id;

            return (
              <div key={table.id} className="relative">
                <button
                  type="button"
                  onClick={() => selectTable(table)}
                  onMouseEnter={() => setHoveredId(table.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(table.id)}
                  onBlur={() => setHoveredId(null)}
                  className={`flex w-full flex-col items-center justify-center rounded-xl border-2 px-2 py-3 text-center transition ${
                    isSelected
                      ? "border-red-800 bg-red-50 shadow-sm"
                      : "border-emerald-600/35 bg-emerald-50/80 hover:border-red-800/50 hover:bg-cream"
                  }`}
                  aria-pressed={isSelected}
                  aria-label={`Mesa ${table.number}, ${table.capacity} personas, ${tableTypeLabel(table.zone)}`}
                >
                  <span className="text-xl font-bold tabular-nums text-stone-900">{table.number}</span>
                  <span
                    className={`mt-1 inline-flex items-center gap-1 text-[0.7rem] font-semibold ${
                      isSelected ? "text-red-900" : "text-emerald-800"
                    }`}
                  >
                    <HiOutlineUserGroup className="h-3.5 w-3.5" />
                    {table.capacity}
                  </span>
                </button>

                {/* Tip al hover / focus: zona, capacidad y estado */}
                {showTip ? (
                  <div className="pointer-events-none absolute left-1/2 top-full z-20 mt-1.5 w-44 -translate-x-1/2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-left text-xs shadow-lg shadow-stone-900/10">
                    <p className="font-semibold text-stone-900">Mesa {table.number}</p>
                    <p className="mt-0.5 text-stone-600">
                      Zona: {tableTypeLabel(table.zone)}
                    </p>
                    <p className="text-stone-600">Hasta {table.capacity} personas</p>
                    <p className="mt-1 font-medium text-emerald-800">Libre en esa franja</p>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {selected ? (
        <p className="mt-3 text-xs text-stone-600">
          Seleccionada: <span className="font-semibold text-stone-900">Mesa {selected.number}</span>
          {" · "}
          {tableTypeLabel(selected.zone)} · máx. {selected.capacity} pers.
        </p>
      ) : showMap || freeTables.length > 0 ? (
        <p className="mt-3 text-xs text-stone-500">
          {showMap ? "Pulsa una mesa libre del plano." : "Pasa el ratón (o enfoca) una mesa para ver el detalle."}
        </p>
      ) : null}
    </div>
  );
}
