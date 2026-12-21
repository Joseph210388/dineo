import { HiOutlineUserGroup } from "react-icons/hi";

// Sin "use client": son piezas de pintado puras, así sirven tanto en páginas de servidor como de cliente.

/** ¿Alguna mesa tiene ya posición en el plano? Si no, se usa la cuadrícula de siempre. */
export function hasFloorLayout(tables) {
  return tables.some((table) => table.x != null && table.y != null);
}

// El estado se comunica con color Y con texto/forma (borde, etiqueta), no solo con color
const TONE_CLASSES = {
  selected: "border-2 border-red-800 bg-red-800 text-white shadow-lg shadow-red-900/30 ring-4 ring-red-700/25",
  busy: "border-red-700/50 bg-red-50 text-red-900",
  free: "border-emerald-600/40 bg-emerald-50 text-emerald-900",
  neutral: "border-stone-300 bg-cream-light text-stone-700",
};

// compact: mapas pequeños de solo lectura (ficha, plano del día); el editor usa el tamaño normal, más cómodo de arrastrar
export function tableChipClass(tone = "neutral", compact = false) {
  const size = compact ? "h-10 w-10 sm:h-11 sm:w-11" : "h-11 w-11 sm:h-12 sm:w-12 lg:h-14 lg:w-14";
  return `flex ${size} flex-col items-center justify-center rounded-xl border text-center leading-none ${
    TONE_CLASSES[tone] || TONE_CLASSES.neutral
  }`;
}

function tooltipPlacement(table) {
  const horizontal = table.x <= 25 ? "left-0" : table.x >= 75 ? "right-0" : "left-1/2 -translate-x-1/2";
  const vertical = table.y >= 70 ? "bottom-full mb-1.5" : "top-full mt-1.5";
  return `${horizontal} ${vertical}`;
}

/** Una mesa dibujada sobre el plano: número, aforo y, si hace falta, etiqueta y ficha emergente. */
export function MapTable({ table, tone = "neutral", tag = null, caption = null, tooltip = null, ariaLabel }) {
  return (
    <div className="group relative">
      {tag ? (
        // Si la mesa está pegada al muro de arriba, la etiqueta va debajo para que no se corte
        <span
          className={`absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-red-800 px-1.5 py-0.5 text-xs font-semibold text-white ${
            table.y < 22 ? "top-full mt-1" : "-top-6"
          }`}
        >
          {tag}
        </span>
      ) : null}
      <div
        tabIndex={tooltip ? 0 : undefined}
        role="group"
        aria-label={ariaLabel}
        aria-current={tone === "selected" ? "true" : undefined}
        className={`${tableChipClass(tone, true)} outline-none transition focus-visible:ring-4 focus-visible:ring-red-700/30`}
      >
        <span className="text-sm font-bold tabular-nums sm:text-base">{table.number}</span>
        <span className="mt-0.5 inline-flex items-center gap-0.5 text-xs font-medium">
          <HiOutlineUserGroup className="h-3 w-3" aria-hidden />
          {table.capacity}
        </span>
      </div>
      {caption ? <p className="mt-0.5 text-center text-xs font-medium tabular-nums text-stone-700">{caption}</p> : null}
      {tooltip ? (
        <div
          className={`pointer-events-none absolute z-20 hidden w-44 max-w-[70vw] rounded-xl border border-stone-200 bg-cream-light px-3 py-2 text-left text-xs shadow-lg shadow-stone-900/10 group-focus-within:block group-hover:block ${tooltipPlacement(table)}`}
        >
          {tooltip}
        </div>
      ) : null}
    </div>
  );
}

/** Fondo del plano: la imagen subida o, si no hay, un lienzo con cuadrícula que simula el salón. */
export function MapCanvas({ planUrl, canvasRef = null, children, className = "" }) {
  return (
    <div
      ref={canvasRef}
      className={`relative w-full overflow-hidden rounded-2xl border border-stone-300 bg-cream ${className}`}
    >
      {planUrl ? (
        <img src={planUrl} alt="Plano del local" draggable={false} className="pointer-events-none block h-auto w-full select-none" />
      ) : (
        <div
          aria-hidden="true"
          className="aspect-[4/3] w-full bg-[radial-gradient(circle,#d6d3d1_1px,transparent_1px)] [background-size:24px_24px]"
        />
      )}
      {children}
    </div>
  );
}

/**
 * Plano del local con las mesas en su sitio real.
 * renderTable(table) decide cómo se ve cada mesa (libre, ocupada, elegida...).
 */
export default function RestaurantMap({ tables, planUrl = null, renderTable }) {
  const placed = tables.filter((table) => table.x != null && table.y != null);
  const unplaced = tables.filter((table) => table.x == null || table.y == null);

  return (
    <div>
      <MapCanvas planUrl={planUrl}>
        <ul className="absolute inset-0">
          {placed.map((table) => (
            <li
              key={table.id}
              // Al pasar el ratón o enfocar, la mesa sube de capa: su ficha emergente no debe quedar tapada por las mesas siguientes
              className="absolute -translate-x-1/2 -translate-y-1/2 hover:z-30 focus-within:z-30"
              style={{ left: `${table.x}%`, top: `${table.y}%` }}
            >
              {renderTable(table)}
            </li>
          ))}
        </ul>
      </MapCanvas>
      {unplaced.length ? (
        <p className="mt-2 text-xs text-stone-600">
          Sin colocar en el plano: {unplaced.map((table) => `Mesa ${table.number}`).join(", ")}.
        </p>
      ) : null}
    </div>
  );
}
