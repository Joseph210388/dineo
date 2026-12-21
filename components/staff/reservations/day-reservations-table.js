"use client";

import { HiOutlineClipboardList, HiOutlineEye, HiOutlineLockClosed, HiOutlinePlus, HiOutlineTrash } from "react-icons/hi";
import StaffLink from "../staff-link";
import { ReservationBadge } from "../status-badge";
import DataTable from "../../data-table/data-table";
import { formatDurationLabel } from "../../../lib/reservation-duration";
import { usePaginator } from "../../../lib/use-paginator";
import { TABLE_PAGE_SIZE } from "../../../lib/search-text";

const iconButtonClass =
  "inline-flex h-11 w-11 items-center justify-center rounded-lg border transition focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20 sm:h-9 sm:w-9";

// En un día pasado solo se consulta: la ficha en lugar de la edición y sin botón de borrar
function getColumns(onDelete, isPast) {
  return [
    {
      key: "time",
      header: "Franja",
      cell: (reservation) => (
        <>
          <p className="whitespace-nowrap font-semibold tabular-nums text-stone-900">{reservation.timeRangeLabel || reservation.time}</p>
          {reservation.durationMinutes ? (
            <p className="text-xs text-stone-600">{formatDurationLabel(reservation.durationMinutes)}</p>
          ) : null}
        </>
      ),
    },
    {
      key: "guest",
      header: "Cliente",
      cell: (reservation) => (
        <div className="min-w-0">
          <p className="font-medium text-stone-800">{reservation.guestName}</p>
          <p className="truncate text-xs text-stone-600">{reservation.guestEmail}</p>
          <p className="mt-0.5 text-xs tabular-nums text-stone-600 sm:hidden">
            Mesa {reservation.tableNumber ?? "—"} · {reservation.people} pers.
          </p>
        </div>
      ),
    },
    { key: "table", header: "Mesa", hideBelow: "sm", cell: (reservation) => <span className="tabular-nums text-stone-700">{reservation.tableNumber ?? "—"}</span> },
    { key: "people", header: "Pers.", hideBelow: "sm", cell: (reservation) => <span className="tabular-nums text-stone-700">{reservation.people}</span> },
    { key: "status", header: "Estado", cell: (reservation) => <ReservationBadge status={reservation.status} /> },
    {
      key: "actions",
      header: "Acciones",
      headerClassName: "text-center",
      cell: (reservation) => (
        <div className="flex items-center justify-center gap-1.5">
          <StaffLink
            href={isPast ? `/staff/reservations/${reservation.id}/ficha` : `/staff/reservations/${reservation.id}`}
            className={`${iconButtonClass} border-stone-300 text-stone-700 hover:border-red-700 hover:text-red-800`}
            title={isPast ? "Ver ficha" : "Ver reserva"}
            aria-label={`${isPast ? "Ver ficha de" : "Ver reserva de"} ${reservation.guestName}`}
          >
            {isPast ? <HiOutlineClipboardList className="h-5 w-5" aria-hidden /> : <HiOutlineEye className="h-5 w-5" aria-hidden />}
          </StaffLink>
          {isPast ? null : (
            <button
              type="button"
              onClick={() => onDelete(reservation)}
              className={`${iconButtonClass} border-red-200 text-red-700 hover:bg-red-50`}
              title="Eliminar reserva"
              aria-label={`Eliminar reserva de ${reservation.guestName}`}
            >
              <HiOutlineTrash className="h-5 w-5" aria-hidden />
            </button>
          )}
        </div>
      ),
    },
  ];
}

/** Reservas del día elegido: es lo principal de la pantalla, por eso lleva el peso visual. */
export default function DayReservationsTable({ reservations, activeCount, isPast = false, onNew, onDelete, onShowHistory }) {
  const paginator = usePaginator(reservations, TABLE_PAGE_SIZE);

  return (
    <section aria-labelledby="day-reservations-title">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 id="day-reservations-title" className="text-base font-semibold text-stone-900">
          Reservas del día
        </h2>
        <p className="text-sm text-stone-600">
          <span className="font-semibold tabular-nums text-stone-900">{activeCount}</span> activas
        </p>
      </div>

      {isPast ? (
        <p className="mb-3 flex items-center gap-2 rounded-xl border border-stone-300 bg-cream-light px-3 py-2 text-sm text-stone-700">
          <HiOutlineLockClosed className="h-4 w-4 shrink-0" aria-hidden />
          Día pasado: solo consulta. Las reservas pasadas no se pueden modificar.
        </p>
      ) : null}

      {reservations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-cream-light px-4 py-12 text-center">
          <p className="text-sm font-medium text-stone-800">No hay reservas este día</p>
          <p className="mt-1 text-sm text-stone-600">{isPast ? "No hubo reservas este día." : "Crea una nueva o consulta otro día en el historial."}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {isPast ? null : (
            <button
              type="button"
              onClick={onNew}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-red-800 px-4 text-sm font-semibold text-white hover:bg-red-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/30"
            >
              <HiOutlinePlus className="h-4 w-4" aria-hidden />
              Nueva reserva
            </button>
            )}
            <button
              type="button"
              onClick={onShowHistory}
              className="min-h-11 rounded-xl border border-stone-300 px-4 text-sm font-medium text-stone-700 hover:border-red-700 hover:text-red-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20"
            >
              Ver historial
            </button>
          </div>
        </div>
      ) : (
        <DataTable caption="Reservas del día" columns={getColumns(onDelete, isPast)} paginator={paginator} />
      )}
    </section>
  );
}
