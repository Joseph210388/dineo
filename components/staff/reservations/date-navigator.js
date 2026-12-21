"use client";

import { useEffect, useState } from "react";
import { HiOutlineChevronLeft, HiOutlineChevronRight } from "react-icons/hi";
import { normalizeDateText } from "../../../lib/reservation-date";

const iconButtonClass =
  "inline-flex h-11 w-11 items-center justify-center rounded-lg text-stone-700 transition hover:bg-cream focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20 sm:h-9 sm:w-9";

export function shiftDate(isoDate, days) {
  const date = new Date(`${isoDate}T12:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

// Fecha local (no UTC) para que «Hoy» no salte de día por la zona horaria
export function getTodayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Selector de día: anterior, calendario, siguiente y atajo a «Hoy». */
// todayIso llega por prop (se calcula en el navegador) para evitar diferencias servidor/cliente
export default function DateNavigator({ date, todayIso, onChange }) {
  const isToday = date === todayIso;
  // Mientras se teclea el año el campo pasa por fechas a medias (0002, 0020…): se guardan aquí y solo se navega con una fecha válida
  const [draft, setDraft] = useState(date);
  useEffect(() => setDraft(date), [date]);

  function handleDraftChange(event) {
    const next = event.target.value;
    setDraft(next);
    if (normalizeDateText(next)) {
      onChange(next);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center rounded-xl border border-stone-200 bg-cream-light p-0.5 focus-within:border-red-700 focus-within:ring-4 focus-within:ring-red-700/15">
        <button type="button" aria-label="Día anterior" onClick={() => onChange(shiftDate(date, -1))} className={iconButtonClass}>
          <HiOutlineChevronLeft className="h-4 w-4" />
        </button>
        <label className="sr-only" htmlFor="staff-res-date">
          Elegir fecha
        </label>
        <input
          id="staff-res-date"
          type="date"
          value={draft}
          onChange={handleDraftChange}
          className="h-11 w-[9.5rem] border-0 bg-transparent px-1 text-center sm:h-9 text-sm font-semibold tabular-nums text-stone-800 outline-none"
        />
        <button type="button" aria-label="Día siguiente" onClick={() => onChange(shiftDate(date, 1))} className={iconButtonClass}>
          <HiOutlineChevronRight className="h-4 w-4" />
        </button>
      </div>
      <button
        type="button"
        disabled={isToday || !todayIso}
        aria-current={isToday ? "date" : undefined}
        onClick={() => onChange(todayIso)}
        className="min-h-11 rounded-xl border border-stone-300 bg-cream-light px-3 text-sm font-medium text-stone-700 transition hover:border-red-700 hover:text-red-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20 disabled:cursor-default disabled:opacity-50 disabled:hover:border-stone-300 disabled:hover:text-stone-700 sm:min-h-9"
      >
        Hoy
      </button>
    </div>
  );
}
