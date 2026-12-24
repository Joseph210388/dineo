import { Suspense } from "react";
import StaffLink from "../../components/staff/staff-link";
import { getDashboardStats } from "../../backend/actions/staff";
import { formatMoney, formatDate, reservationStatusLabel } from "../../backend/staff-format";
import KpiStrip from "../../components/staff/dashboard/kpi-strip";
import SalesChart from "../../components/staff/dashboard/sales-chart";
import DashboardFilter from "../../components/staff/dashboard/dashboard-filter";
import { resolveDateRange } from "../../lib/date-range";
import BarList from "../../components/staff/dashboard/bar-list";
import { ReservationBadge } from "../../components/staff/status-badge";

// Mismos tonos que las etiquetas de estado, algo más intensos para que la barra se vea sobre crema
const STATUS_COLORS = {
  pending: "bg-amber-500",
  confirmed: "bg-emerald-600",
  completed: "bg-sky-600",
  cancelled: "bg-stone-400",
};

function DashboardSkeleton() {
  return (
    <div className="mt-4 space-y-4" role="status" aria-busy="true" aria-label="Cargando resumen">
      <div className="h-72 animate-pulse rounded-2xl border border-stone-200 bg-cream-light sm:h-40 xl:h-20" />
      <div className="h-80 animate-pulse rounded-2xl border border-stone-200 bg-cream-light" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-48 animate-pulse rounded-2xl border border-stone-200 bg-cream-light" />
        <div className="h-48 animate-pulse rounded-2xl border border-stone-200 bg-cream-light" />
      </div>
    </div>
  );
}

async function DashboardBody({ range }) {
  const stats = await getDashboardStats(range);

  const kpis = [
    { label: "Cobrado", value: formatMoney(stats.sales), hint: "En el periodo" },
    { label: "Reservas", value: stats.reservationCount, hint: "En el periodo" },
    { label: "Ticket medio", value: formatMoney(stats.paidCount ? stats.sales / stats.paidCount : 0), hint: "Por reserva cobrada" },
    { label: "Pendientes", value: stats.pendingCount, hint: "Todas, sin filtro" },
    { label: "Carta", value: stats.availableDishes, hint: `De ${stats.dishCount} platos` },
    { label: "Clientes", value: stats.customerCount, hint: "Activos" },
    { label: "Equipo", value: stats.staffCount, hint: "Personal" },
  ];

  const statusItems = Object.keys(STATUS_COLORS).map((status) => ({
    label: reservationStatusLabel(status),
    value: stats.statusCounts[status] ?? 0,
    barClass: STATUS_COLORS[status],
  }));

  return (
    <div className="mt-4 space-y-4">
      <KpiStrip items={kpis} />

      <SalesChart points={stats.salesSeries} unit={stats.seriesUnit} />

      <div className="grid gap-4 lg:grid-cols-2">
        <BarList title="Reservas por estado" subtitle="En el periodo elegido" items={statusItems} emptyText="Sin reservas en este periodo." />
        <BarList
          title="Platos más pedidos"
          subtitle="Unidades en el periodo elegido"
          items={stats.topDishes.map((dish) => ({ label: dish.name, value: dish.units }))}
          emptyText="Aún no hay pedidos en este periodo."
        />
      </div>

      <section className="rounded-2xl border border-stone-200 bg-cream-light">
        <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3 sm:px-5">
          <h2 className="text-base text-stone-900">Reservas del periodo</h2>
          <StaffLink href="/staff/reservations" className="inline-flex min-h-11 items-center text-sm text-red-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700">
            Ver todas
          </StaffLink>
        </div>

        {stats.recentReservations.length === 0 ? (
          <p className="px-4 py-8 text-sm text-stone-600">Sin reservas en este periodo.</p>
        ) : (
          <ul className="divide-y divide-stone-200">
            {stats.recentReservations.map((reservation) => (
              <li key={reservation.id}>
                <StaffLink
                  href={`/staff/reservations/${reservation.id}`}
                  className="flex flex-col gap-2 px-4 py-3 transition hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-700 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div>
                    <p className="font-medium text-stone-800">{reservation.guestName}</p>
                    <p className="text-xs text-stone-600">
                      {formatDate(reservation.date)} · {reservation.time}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <ReservationBadge status={reservation.status} />
                    <span className="text-sm font-medium text-stone-800">{formatMoney(reservation.total)}</span>
                  </div>
                </StaffLink>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default async function StaffHomePage({ searchParams }) {
  const range = resolveDateRange(await searchParams);

  return (
    <main className="mx-auto w-full max-w-6xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <DashboardFilter range={range} />
        <StaffLink
          href="/staff/dishes/new"
          className="inline-flex min-h-11 w-fit items-center rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
        >
          Nuevo plato
        </StaffLink>
      </div>

      {/* La clave reinicia la gráfica y muestra la carga al cambiar de periodo */}
      <Suspense key={`${range.from}_${range.to}`} fallback={<DashboardSkeleton />}>
        <DashboardBody range={range} />
      </Suspense>
    </main>
  );
}
