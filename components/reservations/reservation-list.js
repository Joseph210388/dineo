import Link from "next/link";
import { HiChevronRight } from "react-icons/hi";
import { formatDate, formatMoney, formatTime } from "../../backend/staff-format";
import { reservationCode } from "../../lib/reservation-summary";
import { ReservationBadge } from "../staff/status-badge";

// Misma rejilla en la cabecera y en las filas para que las columnas coincidan
const COLUMNS = "md:grid-cols-[5rem_minmax(0,1.6fr)_6rem_7rem_6rem_1.25rem]";

/** Lista de reservas: tabla en pantallas anchas, fichas compactas en móvil. Cada fila abre su detalle. */
export default function ReservationList({ reservations }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <div aria-hidden className={`hidden gap-3 bg-red-800 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-white md:grid ${COLUMNS}`}>
        <span>Nº</span>
        <span>Fecha y hora</span>
        <span>Personas</span>
        <span>Estado</span>
        <span className="text-right">Total</span>
      </div>

      <ul className="divide-y divide-stone-100">
        {reservations.map((reservation) => (
          <li key={reservation._id}>
            <Link
              href={`/reservation/${reservation._id}`}
              className={`grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-1.5 px-4 py-3.5 transition hover:bg-cream/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-700 md:px-5 ${COLUMNS}`}
            >
              <span className="hidden text-sm font-semibold text-stone-600 md:block">{reservationCode(reservation._id)}</span>
              <span className="min-w-0 text-sm font-semibold text-stone-900">
                {formatDate(reservation.reservationDate)} · {formatTime(reservation.reservationTime)}
              </span>
              <span className="order-3 col-span-3 text-xs text-stone-600 md:order-none md:col-span-1 md:text-sm">
                <span className="md:hidden">{reservationCode(reservation._id)} · </span>
                {reservation.numberOfPeople} {reservation.numberOfPeople === 1 ? "persona" : "personas"}
                <span className="md:hidden"> · {formatMoney(reservation.total_price)}</span>
              </span>
              <span>
                <ReservationBadge status={reservation.status} />
              </span>
              <span className="hidden text-right text-sm font-semibold tabular-nums text-stone-900 md:block">{formatMoney(reservation.total_price)}</span>
              <HiChevronRight className="h-5 w-5 text-stone-500" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
