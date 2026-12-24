/** Indicadores compactos en una sola franja; en pantallas estrechas se reparten en varias filas. */
export default function KpiStrip({ items }) {
  return (
    // gap-px sobre fondo gris dibuja los separadores sin calcular bordes por breakpoint
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-stone-200 bg-stone-200 sm:grid-cols-4 lg:grid-cols-[repeat(3,minmax(0,1.4fr))_repeat(4,minmax(0,1fr))]">
      {items.map((item) => (
        // La última celda ocupa el hueco que deja el número impar
        <div key={item.label} className="min-w-0 bg-cream-light px-3 py-2.5 last:col-span-2 lg:last:col-span-1">
          <dt className="text-[0.6875rem] font-medium uppercase tracking-wide text-stone-600">{item.label}</dt>
          <dd className="mt-0.5 text-base font-semibold xl:text-lg tabular-nums text-stone-900">{item.value}</dd>
          <dd className="text-xs text-stone-600">{item.hint}</dd>
        </div>
      ))}
    </dl>
  );
}
