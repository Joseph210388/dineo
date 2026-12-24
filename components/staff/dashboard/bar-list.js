import ChartCard from "./chart-card";

/** Barras horizontales con nombre y cifra escritos, para no depender solo del color. */
export default function BarList({ title, subtitle, items, emptyText }) {
  const max = Math.max(0, ...items.map((item) => item.value));

  return (
    <ChartCard title={title} subtitle={subtitle}>
      {max === 0 ? (
        <p className="py-8 text-center text-sm text-stone-600">{emptyText}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item.label}>
              <div className="flex justify-between gap-3 text-sm text-stone-800">
                <span className="truncate">{item.label}</span>
                <span className="font-medium tabular-nums">{item.value}</span>
              </div>
              <div className="mt-1 h-2 rounded bg-stone-200/70" aria-hidden="true">
                <div className={`h-full rounded ${item.barClass || "bg-red-800"}`} style={{ width: `${(item.value / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </ChartCard>
  );
}
