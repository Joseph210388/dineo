"use client";

import { useState } from "react";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi";
import { formatMoney } from "../../../backend/staff-format";
import ChartCard from "./chart-card";

const dayFormat = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" });
const monthFormat = new Intl.DateTimeFormat("es-ES", { month: "short", year: "numeric" });
const arrowClass =
  "inline-flex h-11 w-11 items-center justify-center rounded-lg text-stone-700 hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 disabled:opacity-30";

/**
 * Columnas de lo cobrado por día o por mes. En móvil cada columna es demasiado fina para tocarla,
 * así que todo el gráfico responde como un único control y la columna elegida se lee arriba.
 */
export default function SalesChart({ points, unit }) {
  const [active, setActive] = useState(Math.max(0, points.length - 1));
  const unitName = unit === "month" ? "mes" : "día";
  const format = unit === "month" ? monthFormat : dayFormat;
  const formatPoint = (point) => format.format(new Date(`${point.date}T00:00:00`));
  const max = Math.max(0, ...points.map((point) => point.total));
  const total = points.reduce((sum, point) => sum + point.total, 0);
  const readout = max > 0 ? `${formatPoint(points[active])}: ${formatMoney(points[active].total)}` : "";

  const select = (index) => setActive(Math.min(points.length - 1, Math.max(0, index)));

  function handlePointer(event) {
    const box = event.currentTarget.getBoundingClientRect();
    select(Math.floor(((event.clientX - box.left) / box.width) * points.length));
  }

  function handleKeyDown(event) {
    const targets = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: points.length - 1 };
    if (event.key in targets) {
      event.preventDefault();
      select(targets[event.key]);
    }
  }

  return (
    <ChartCard title={`Cobrado por ${unitName}`} subtitle={`En el periodo · ${formatMoney(total)}`}>
      {max === 0 ? (
        <p className="py-10 text-center text-sm text-stone-600">No hay cobros en este periodo.</p>
      ) : (
        <>
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-sm font-medium tabular-nums text-stone-900">{readout}</p>
            <div className="flex">
              <button type="button" className={arrowClass} aria-label={`Ver ${unitName} anterior`} disabled={active === 0} onClick={() => select(active - 1)}>
                <HiChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button type="button" className={arrowClass} aria-label={`Ver ${unitName} siguiente`} disabled={active === points.length - 1} onClick={() => select(active + 1)}>
                <HiChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
          <p className="text-xs tabular-nums text-stone-600">Máximo: {formatMoney(max)}</p>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Columna de la gráfica de cobros"
            aria-valuemin={1}
            aria-valuemax={points.length}
            aria-valuenow={active + 1}
            aria-valuetext={readout}
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointer}
            onPointerMove={handlePointer}
            className="mt-1 flex h-40 touch-pan-y items-stretch gap-0.5 border-b border-stone-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 sm:h-48"
          >
            {points.map((point, index) => (
              <span key={point.date} className={`flex flex-1 items-end ${index === active ? "bg-stone-200/70" : ""}`}>
                {/* Altura mínima para que un día con poco importe no parezca vacío */}
                <span
                  className={`w-full rounded-t ${index === active ? "bg-red-600" : "bg-red-800"}`}
                  style={{ height: `${(point.total / max) * 100}%`, minHeight: point.total > 0 ? 2 : 0 }}
                />
              </span>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-stone-600" aria-hidden="true">
            <span>{formatPoint(points[0])}</span>
            {points.length > 2 ? <span>{formatPoint(points[Math.floor(points.length / 2)])}</span> : null}
            {points.length > 1 ? <span>{formatPoint(points.at(-1))}</span> : null}
          </div>
        </>
      )}
    </ChartCard>
  );
}
