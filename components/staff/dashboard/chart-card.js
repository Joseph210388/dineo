/** Marco común de las gráficas del Resumen. */
export default function ChartCard({ title, subtitle, children }) {
  return (
    <section className="min-w-0 rounded-2xl border border-stone-200 bg-cream-light p-4 sm:p-5">
      <h2 className="text-base text-stone-900">{title}</h2>
      <p className="text-xs text-stone-600">{subtitle}</p>
      {children}
    </section>
  );
}
