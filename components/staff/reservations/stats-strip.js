const STATS = [
  { key: "totalReservations", label: "Reservas", valueClass: "text-red-800" },
  { key: "diners", label: "Comensales", valueClass: "text-stone-900" },
  { key: "reservedTables", label: "Mesas con reserva", valueClass: "text-stone-900" },
  { key: "availableTables", label: "Mesas sin reserva", valueClass: "text-emerald-800" },
];

/** Resumen del día en una sola franja: una tarjeta con 4 celdas en vez de 4 tarjetas sueltas. */
export default function StatsStrip({ stats }) {
  return (
    <dl className="grid grid-cols-2 divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-cream-light shadow-sm shadow-stone-900/5 sm:grid-cols-4 sm:divide-x [&>div:nth-child(n+3)]:border-t [&>div:nth-child(n+3)]:border-stone-200 sm:[&>div:nth-child(n+3)]:border-t-0 [&>div:nth-child(even)]:border-l [&>div:nth-child(even)]:border-stone-200 sm:[&>div:nth-child(even)]:border-l-0">
      {STATS.map((item) => (
        <div key={item.key} className="px-4 py-3 sm:px-5">
          <dt className="text-xs font-medium uppercase tracking-wide text-stone-600">{item.label}</dt>
          <dd className={`mt-1 text-2xl font-semibold tabular-nums ${item.valueClass}`}>{stats?.[item.key] ?? 0}</dd>
        </div>
      ))}
    </dl>
  );
}
