"use client";

import { useEffect, useRef, useState } from "react";
import { HiOutlineCalendar, HiOutlineChevronLeft, HiOutlineChevronRight } from "react-icons/hi";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const SHORT_MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

const pad = (number) => String(number).padStart(2, "0");
// Se arma el texto a mano (no con toISOString) para que la zona horaria no corra el día
const toIso = (year, month, day) => `${year}-${pad(month + 1)}-${pad(day)}`;

// "Hoy" según el reloj del local, no el del navegador
function getTodayIso() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
}

function parseIso(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return { year, month: month - 1, day };
}

function formatShort(iso) {
  const { year, month, day } = parseIso(iso);
  return `${day} ${SHORT_MONTHS[month]} ${year}`;
}

function addDays(iso, amount) {
  const { year, month, day } = parseIso(iso);
  const date = new Date(Date.UTC(year, month, day + amount));
  return toIso(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function buildMonthCells(year, month) {
  // Lunes primero: getUTCDay() devuelve 0 para domingo
  const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return [...Array(offset).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
}

function getPresets(today) {
  const { year, month } = parseIso(today);
  const lastDayPrevMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const prevYear = month === 0 ? year - 1 : year;
  const prevMonth = month === 0 ? 11 : month - 1;
  return [
    { label: "Hoy", from: today, to: today },
    { label: "Últimos 7 días", from: addDays(today, -6), to: today },
    { label: "Este mes", from: toIso(year, month, 1), to: today },
    { label: "Mes anterior", from: toIso(prevYear, prevMonth, 1), to: toIso(prevYear, prevMonth, lastDayPrevMonth) },
  ];
}

/**
 * Selector de rango de fechas: se pulsa un día de inicio y otro de fin.
 * value: { from, to } en formato AAAA-MM-DD ("" si no hay) · onChange({ from, to })
 */
export default function DateRangePicker({ label, value, onChange, className = "" }) {
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  // Primer día elegido mientras se espera el segundo; no se aplica el filtro hasta completar el rango
  const [pendingStart, setPendingStart] = useState("");
  const [view, setView] = useState(() => parseIso(value.from || getTodayIso()));
  const today = getTodayIso();

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    function onPointerDown(event) {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
        setPendingStart("");
      }
    }
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
        setPendingStart("");
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function openPicker() {
    setView(parseIso(value.from || getTodayIso()));
    setPendingStart("");
    setOpen((current) => !current);
  }

  function shiftMonth(amount) {
    setView((current) => {
      const date = new Date(Date.UTC(current.year, current.month + amount, 1));
      return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: 1 };
    });
  }

  function apply(range) {
    onChange(range);
    setPendingStart("");
    setOpen(false);
  }

  function pickDay(iso) {
    if (!pendingStart) {
      setPendingStart(iso);
      return;
    }
    // Da igual en qué orden se pulsen los dos días
    apply(iso >= pendingStart ? { from: pendingStart, to: iso } : { from: iso, to: pendingStart });
  }

  const hasValue = Boolean(value.from || value.to);
  const summary = !hasValue
    ? "Cualquier fecha"
    : value.from && value.to
      ? value.from === value.to
        ? formatShort(value.from)
        : `${formatShort(value.from)} – ${formatShort(value.to)}`
      : value.from
        ? `Desde ${formatShort(value.from)}`
        : `Hasta ${formatShort(value.to)}`;

  const cells = buildMonthCells(view.year, view.month);
  const rangeStart = pendingStart || value.from;
  const rangeEnd = pendingStart ? "" : value.to;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <span className="mb-1 block text-xs font-medium text-stone-600">{label}</span>
      <button
        type="button"
        onClick={openPicker}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 rounded-xl border border-stone-300 bg-cream-light px-3.5 py-3 text-sm text-stone-800 outline-none transition hover:border-red-700 focus-visible:border-red-700 focus-visible:ring-4 focus-visible:ring-red-700/15"
      >
        <HiOutlineCalendar className="h-4 w-4 shrink-0 text-stone-500" aria-hidden />
        <span className={`truncate ${hasValue ? "font-medium" : "text-stone-600"}`}>{summary}</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={`${label}: elegir rango de fechas`}
          className="absolute left-0 top-full z-30 mt-2 w-[min(20.5rem,calc(100vw-2rem))] rounded-xl border border-stone-300 bg-cream p-3 shadow-lg shadow-stone-900/15"
        >
          <div className="flex flex-wrap gap-1.5 pb-3">
            {getPresets(today).map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => apply({ from: preset.from, to: preset.to })}
                className="min-h-9 rounded-full bg-cream-light px-3 py-1 text-xs font-medium text-stone-700 ring-1 ring-stone-200 hover:ring-red-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/25"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between pb-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Mes anterior"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-700 hover:bg-cream-light focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20"
            >
              <HiOutlineChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <p aria-live="polite" className="text-sm font-semibold capitalize text-stone-800">
              {MONTHS[view.month]} {view.year}
            </p>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Mes siguiente"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-700 hover:bg-cream-light focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20"
            >
              <HiOutlineChevronRight className="h-5 w-5" aria-hidden />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[0.7rem] font-semibold uppercase text-stone-500">
            {WEEKDAYS.map((day) => (
              <span key={day} className="py-1">{day}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-0.5">
            {cells.map((day, index) => {
              if (!day) {
                return <span key={`empty-${index}`} />;
              }
              const iso = toIso(view.year, view.month, day);
              const isStart = iso === rangeStart;
              const isEnd = iso === rangeEnd;
              const inside = rangeStart && rangeEnd && iso > rangeStart && iso < rangeEnd;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => pickDay(iso)}
                  aria-pressed={isStart || isEnd || Boolean(inside)}
                  aria-label={formatShort(iso)}
                  className={`h-10 text-sm tabular-nums transition focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/25 ${
                    isStart || isEnd
                      ? "rounded-lg bg-red-800 font-semibold text-white"
                      : inside
                        ? "bg-red-100 text-red-900"
                        : iso === today
                          ? "rounded-lg font-semibold text-red-800 ring-1 ring-red-300 hover:bg-cream-light"
                          : "rounded-lg text-stone-700 hover:bg-cream-light"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-stone-200 pt-2.5">
            <p className="text-xs text-stone-500">{pendingStart ? "Ahora elige el día final" : "Elige el día inicial y el final"}</p>
            {hasValue || pendingStart ? (
              <button
                type="button"
                onClick={() => apply({ from: "", to: "" })}
                className="rounded-lg px-2 py-1.5 text-xs font-semibold text-red-800 hover:bg-cream-light"
              >
                Borrar
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
