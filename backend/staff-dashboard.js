import { unstable_cache } from "next/cache";
import { sql } from "./db";

function toDateText(value) {
  if (!value) {
    return "";
  }
  if (typeof value === "string") {
    return value.slice(0, 10);
  }
  return new Date(value).toISOString().slice(0, 10);
}

// Por encima de dos meses las columnas diarias no se leen: se agrupa por mes
const MAX_DAILY_POINTS = 62;

async function getSeriesRange(from, to) {
  const days = (Date.parse(to) - Date.parse(from)) / 86400000 + 1;
  if (days <= MAX_DAILY_POINTS) {
    return { unit: "day", start: from, end: to };
  }
  // En rangos largos se recorta a lo que tiene datos para no pintar años vacíos
  const [bounds] = await sql`
    select min(reservation_date)::text as first, max(reservation_date)::text as last
    from reservations
    where reservation_date between ${from}::date and ${to}::date
  `;
  return { unit: "month", start: bounds.first || to, end: bounds.last || to };
}

async function queryDashboardStats(from, to) {
  const series = await getSeriesRange(from, to);
  const step = `1 ${series.unit}`;
  // Un pase por tabla con FILTER: evita muchas subconsultas correlacionadas
  const [row] = await sql`
    with reservation_stats as (
      select
        coalesce(sum(total_price) filter (where status in ('confirmed', 'completed')), 0) as sales,
        count(*) filter (where status in ('confirmed', 'completed'))::int as paid_count,
        count(*)::int as reservation_count
      from reservations
      where reservation_date between ${from}::date and ${to}::date
    ),
    pending as (
      -- Las pendientes son trabajo por hacer: no dependen del periodo elegido
      select count(*)::int as pending_count from reservations where status = 'pending'
    ),
    dish_stats as (
      select
        count(*)::int as dish_count,
        count(*) filter (where is_available = true)::int as available_dishes
      from dishes
    ),
    user_stats as (
      select
        count(*) filter (where is_active = true and role = 'customer')::int as customer_count,
        count(*) filter (where is_active = true and role in ('employee', 'admin'))::int as staff_count
      from users
    ),
    recent as (
      select coalesce(
        json_agg(item order by item.created_at desc),
        '[]'::json
      ) as recent_reservations
      from (
        select
          reservations.id,
          reservations.reservation_date,
          reservations.reservation_time,
          reservations.total_price,
          reservations.status,
          reservations.created_at,
          users.first_name,
          users.last_name
        from reservations
        inner join users on users.id = reservations.user_id
        where reservations.reservation_date between ${from}::date and ${to}::date
        order by reservations.created_at desc
        limit 6
      ) as item
    ),
    daily as (
      -- generate_series rellena con 0 los huecos para que la gráfica no salte fechas
      select coalesce(json_agg(json_build_object('date', bucket::date, 'total', total) order by bucket), '[]'::json) as sales_series
      from (
        select buckets.bucket, coalesce(sum(reservations.total_price), 0) as total
        from generate_series(
          date_trunc(${series.unit}, ${series.start}::date::timestamp),
          ${series.end}::date::timestamp,
          ${step}::interval
        ) as buckets(bucket)
        left join reservations
          on reservations.reservation_date >= buckets.bucket
          and reservations.reservation_date < buckets.bucket + ${step}::interval
          and reservations.reservation_date between ${from}::date and ${to}::date
          and reservations.status in ('confirmed', 'completed')
        group by buckets.bucket
      ) as per_bucket
    ),
    statuses as (
      select coalesce(json_object_agg(status, total), '{}'::json) as status_counts
      from (
        select status, count(*)::int as total
        from reservations
        where reservation_date between ${from}::date and ${to}::date
        group by status
      ) as per_status
    ),
    top_dishes as (
      select coalesce(json_agg(item order by item.units desc), '[]'::json) as top_dishes
      from (
        select reservation_items.dish_name as name, sum(reservation_items.quantity)::int as units
        from reservation_items
        inner join reservations on reservations.id = reservation_items.reservation_id
        where reservations.status <> 'cancelled'
          and reservations.reservation_date between ${from}::date and ${to}::date
        group by reservation_items.dish_name
        order by units desc
        limit 5
      ) as item
    )
    select
      daily.sales_series,
      pending.pending_count,
      statuses.status_counts,
      top_dishes.top_dishes,
      reservation_stats.*,
      dish_stats.*,
      user_stats.*,
      recent.recent_reservations
    from reservation_stats, dish_stats, user_stats, recent, daily, statuses, top_dishes, pending
  `;

  const recentReservations = Array.isArray(row.recent_reservations) ? row.recent_reservations : [];

  return {
    sales: Number(row.sales),
    paidCount: Number(row.paid_count),
    reservationCount: Number(row.reservation_count),
    pendingCount: Number(row.pending_count),
    dishCount: Number(row.dish_count),
    availableDishes: Number(row.available_dishes),
    customerCount: Number(row.customer_count),
    staffCount: Number(row.staff_count),
    seriesUnit: series.unit,
    salesSeries: row.sales_series.map((point) => ({ date: toDateText(point.date), total: Number(point.total) })),
    statusCounts: row.status_counts,
    topDishes: row.top_dishes,
    recentReservations: recentReservations.map((reservation) => ({
      id: String(reservation.id),
      date: toDateText(reservation.reservation_date),
      time: String(reservation.reservation_time).slice(0, 5),
      total: Number(reservation.total_price),
      status: reservation.status,
      guestName: `${reservation.first_name} ${reservation.last_name}`,
    })),
  };
}

// Caché corta: el resumen no necesita ir a Postgres en cada clic del menú
export const getCachedDashboardStats = unstable_cache(queryDashboardStats, ["staff-dashboard-stats-range"], {
  revalidate: 30,
  tags: ["staff-dashboard"],
});
