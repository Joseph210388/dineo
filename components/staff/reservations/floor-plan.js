"use client";

import { useMemo, useState } from "react";
import { HiOutlineUserGroup } from "react-icons/hi";
import RestaurantMap, { MapTable, hasFloorLayout } from "./restaurant-map";
import { formatDurationLabel } from "../../../lib/reservation-duration";
import {
  listOpenHourOptions,
  reservationCoversTime,
  RESTAURANT_OPEN_TIME,
  RESTAURANT_CLOSE_TIME,
} from "../../../lib/restaurant-hours";

const HOUR_OPTIONS = listOpenHourOptions();
const VIEW_ALL_DAY = "all";

// El estado (libre/ocupada) se dice con texto y con color, para no depender solo del color
function TableTile({ table }) {
  const { busy, activeSlots: slots } = table;
  const tipSlot = slots[0];

  return (
    <li className="group relative">
      <div
        tabIndex={0}
        role="group"
        className={`flex w-full flex-col items-center justify-center rounded-xl border px-2 py-2.5 text-center outline-none transition focus-visible:ring-4 focus-visible:ring-red-700/20 ${
          busy ? "border-red-700/40 bg-red-50" : "border-emerald-600/30 bg-emerald-50/70"
        }`}
        aria-label={
          busy
            ? `Mesa ${table.number} ocupada${
                tipSlot
                  ? `, reserva ${tipSlot.id}, ${tipSlot.people} personas, ${formatDurationLabel(tipSlot.durationMinutes)}`
                  : ""
              }`
            : `Mesa ${table.number} libre, ${table.capacity} personas`
        }
      >
        <p className="text-xl font-bold tabular-nums text-stone-900">{table.number}</p>
        <p className={`mt-0.5 inline-flex items-center gap-1 text-xs font-semibold ${busy ? "text-red-800" : "text-emerald-800"}`}>
          <HiOutlineUserGroup className="h-3.5 w-3.5" aria-hidden />
          {table.capacity}
        </p>
        <p className={`mt-1 truncate text-xs font-medium tabular-nums ${busy ? "text-red-900" : "text-emerald-800"}`}>
          {busy && tipSlot ? tipSlot.timeRangeLabel : "Libre"}
        </p>
        {slots.length > 1 ? <p className="text-xs text-red-800">+{slots.length - 1} más</p> : null}
      </div>

      {busy && tipSlot ? (
        <div className="pointer-events-none absolute left-0 top-full z-20 mt-1.5 hidden w-44 max-w-[70vw] rounded-xl border border-stone-200 bg-cream-light px-3 py-2 text-left text-xs shadow-lg shadow-stone-900/10 group-focus-within:block group-hover:block">
          <p className="font-semibold text-stone-900">Reserva #{tipSlot.id}</p>
          <p className="mt-0.5 text-stone-700">{tipSlot.guestName}</p>
          <p className="text-stone-600">
            {tipSlot.people} personas · {formatDurationLabel(tipSlot.durationMinutes)}
          </p>
        </div>
      ) : null}
    </li>
  );
}

/** Plano de mesas: qué mesas están libres u ocupadas a una hora (o en todo el día). */
export default function FloorPlan({ tables, planUrl = null }) {
  const [viewHour, setViewHour] = useState(VIEW_ALL_DAY);

  const tablesAtHour = useMemo(
    () =>
      tables.map((table) => {
        const allSlots = Array.isArray(table.slots) ? table.slots : [];
        const activeSlots =
          viewHour === VIEW_ALL_DAY
            ? allSlots
            : allSlots.filter((slot) => reservationCoversTime(slot.time, slot.endTime, viewHour));
        return { ...table, activeSlots, busy: activeSlots.length > 0 };
      }),
    [tables, viewHour]
  );

  const busyCount = tablesAtHour.filter((table) => table.busy).length;

  return (
    <section
      aria-labelledby="floor-plan-title"
      className="rounded-2xl border border-stone-200 bg-cream-light p-4 shadow-sm shadow-stone-900/5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="floor-plan-title" className="text-base font-semibold text-stone-900">
            Plano de mesas
          </h2>
          <p className="mt-0.5 text-xs text-stone-600">
            Abierto {RESTAURANT_OPEN_TIME} – {RESTAURANT_CLOSE_TIME}
          </p>
        </div>
        <div>
          <label htmlFor="floor-view-hour" className="sr-only">
            Ver ocupación a la hora
          </label>
          <select
            id="floor-view-hour"
            value={viewHour}
            onChange={(event) => setViewHour(event.target.value)}
            className="min-h-11 rounded-xl border border-stone-300 bg-cream-light px-3 text-sm font-semibold tabular-nums text-stone-800 outline-none focus:border-red-700 focus:ring-4 focus:ring-red-700/15 sm:min-h-9"
          >
            <option value={VIEW_ALL_DAY}>Todo el día</option>
            {HOUR_OPTIONS.map((hour) => (
              <option key={hour} value={hour}>
                {hour}
              </option>
            ))}
          </select>
        </div>
      </div>

      {tables.length === 0 ? (
        <p className="mt-6 text-center text-sm text-stone-600">No hay mesas configuradas.</p>
      ) : (
        <>
          <p className="mt-3 text-xs text-stone-600" aria-live="polite">
            {viewHour === VIEW_ALL_DAY ? "Todo el día" : `A las ${viewHour}`}:{" "}
            <span className="font-semibold text-emerald-800">{tables.length - busyCount} libres</span> ·{" "}
            <span className="font-semibold text-red-800">{busyCount} ocupadas</span>
          </p>
          {hasFloorLayout(tablesAtHour) ? (
            <div className="mt-8">
              <RestaurantMap
                tables={tablesAtHour}
                planUrl={planUrl}
                renderTable={(table) => {
                  const slot = table.activeSlots[0];
                  return (
                    <MapTable
                      table={table}
                      tone={table.busy ? "busy" : "free"}
                      caption={table.busy && slot ? slot.timeRangeLabel : null}
                      ariaLabel={
                        table.busy
                          ? `Mesa ${table.number} ocupada${slot ? `, reserva ${slot.id}, ${slot.people} personas` : ""}`
                          : `Mesa ${table.number} libre, ${table.capacity} personas`
                      }
                      tooltip={
                        table.busy && slot ? (
                          <>
                            <p className="font-semibold text-stone-900">Reserva #{slot.id}</p>
                            <p className="mt-0.5 text-stone-700">{slot.guestName}</p>
                            <p className="text-stone-600">
                              {slot.people} personas · {formatDurationLabel(slot.durationMinutes)}
                            </p>
                          </>
                        ) : null
                      }
                    />
                  );
                }}
              />
            </div>
          ) : (
          <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-3 2xl:grid-cols-4">
            {tablesAtHour.map((table) => (
              <TableTile key={table.id} table={table} />
            ))}
          </ul>
          )}
        </>
      )}
    </section>
  );
}
