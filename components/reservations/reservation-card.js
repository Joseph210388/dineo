import { formatDate, formatMoney, formatTime } from "../../backend/staff-format";
import { paymentMethodLabel } from "../../lib/payment-methods";
import {
  dietaryDescription,
  dietaryLabel,
  tableTypeDescription,
  tableTypeLabel,
} from "../../lib/reservation-preferences";
import { isUpcomingReservation, reservationCode } from "../../lib/reservation-summary";
import { ReservationBadge } from "../staff/status-badge";

function guestNameFromNotes(notes, fallback) {
  const match = String(notes || "").match(/A nombre de:\s*([^·]+)/i);
  return match?.[1]?.trim() || fallback;
}

export default function ReservationCard({ reservation, guestFallback }) {
  const guest = guestNameFromNotes(reservation.notes, guestFallback);
  const isUpcoming = isUpcomingReservation(reservation);
  // En canceladas y completadas el estado ya lo dice; «Pasada» sería falso si la fecha no ha llegado
  const showTiming = !["cancelled", "completed"].includes(reservation.status);

  return (
    <article className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm shadow-stone-900/5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-stone-500">
            Comprobante de reserva
          </p>
          <h1 className="mt-0.5 text-lg font-semibold text-stone-900">
            {reservationCode(reservation._id)}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ReservationBadge status={reservation.status} />
          {showTiming ? (
            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-stone-600">
              {isUpcoming ? "Próxima" : "Pasada"}
            </span>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 px-4 py-4 sm:grid-cols-3 sm:px-5">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-stone-500">Titular</p>
          <p className="mt-1 text-sm font-semibold text-stone-900">{guest}</p>
        </div>
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-stone-500">
            Fecha y horario
          </p>
          <p className="mt-1 text-sm font-semibold text-red-900">
            {formatDate(reservation.reservationDate)} · {formatTime(reservation.reservationTime)}
          </p>
        </div>
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-stone-500">
            Capacidad
          </p>
          <p className="mt-1 text-sm font-semibold text-stone-900">
            {reservation.numberOfPeople}{" "}
            {reservation.numberOfPeople === 1 ? "persona" : "personas"}
          </p>
        </div>
      </div>

      <div className="border-t border-stone-100 px-4 py-4 sm:px-5">
        <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-stone-500">
          Desglose del pedido
        </p>
        <ul className="mt-2 divide-y divide-stone-100">
          {(reservation.dishDetail || []).map((dish, index) => (
            <li key={`${reservation._id}-${index}`} className="flex items-center justify-between gap-3 py-2">
              <p className="min-w-0 text-sm text-stone-800">
                <span className="font-semibold text-stone-500">{dish.quantity}×</span> {dish.dishName}
              </p>
              {dish.unitPrice != null ? (
                <p className="shrink-0 text-sm font-semibold tabular-nums text-stone-900">
                  {formatMoney(dish.unitPrice * dish.quantity)}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-3 border-t border-stone-100 px-4 py-4 sm:grid-cols-2 sm:px-5">
        <div className="rounded-xl border border-stone-200/80 bg-cream/60 px-3 py-3">
          <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-red-800/80">
            Mesa
          </p>
          <p className="mt-1 text-sm font-semibold text-stone-900">
            {tableTypeLabel(reservation.tableType)}
          </p>
          {tableTypeDescription(reservation.tableType) ? (
            <p className="mt-0.5 text-xs text-stone-600">
              {tableTypeDescription(reservation.tableType)}
            </p>
          ) : null}
        </div>
        <div className="rounded-xl border border-stone-200/80 bg-cream/60 px-3 py-3">
          <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-red-800/80">
            Dietética
          </p>
          <p className="mt-1 text-sm font-semibold text-stone-900">
            {dietaryLabel(reservation.dietaryNote)}
          </p>
          {dietaryDescription(reservation.dietaryNote) ? (
            <p className="mt-0.5 text-xs text-stone-600">
              {dietaryDescription(reservation.dietaryNote)}
            </p>
          ) : null}
        </div>
        {reservation.kitchenNote ? (
          <div className="rounded-xl border border-stone-200/80 bg-cream/60 px-3 py-3 sm:col-span-2">
            <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-red-800/80">
              Nota para cocina
            </p>
            <p className="mt-1 text-sm text-stone-800">{reservation.kitchenNote}</p>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3 border-t border-stone-100 bg-stone-50/80 px-4 py-4 sm:px-5">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-stone-500">Pago</p>
          <p className="mt-0.5 text-sm font-medium text-stone-800">
            {paymentMethodLabel(reservation.paymentMethod)}
          </p>
          <a
            href={`/api/reservations/${reservation._id}/invoice`}
            className="mt-1 inline-flex min-h-11 items-center text-xs font-semibold text-red-800 hover:underline"
          >
            Descargar factura PDF
          </a>
        </div>
        <div className="rounded-xl border border-red-200 bg-white px-4 py-2.5 text-right">
          <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-stone-500">Total</p>
          <p className="text-lg font-bold text-red-900">{formatMoney(reservation.total_price)}</p>
        </div>
      </div>
    </article>
  );
}
