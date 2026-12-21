import { notFound } from "next/navigation";
import StaffLink from "../../../../../components/staff/staff-link";
import { ReservationBadge } from "../../../../../components/staff/status-badge";
import TableLocationMap from "../../../../../components/staff/reservations/table-location-map";
import PastReservationNotice from "../../../../../components/staff/reservations/past-reservation-notice";
import { getStaffReservation } from "../../../../../backend/actions/staff";
import { getFloorPlanForDate } from "../../../../../backend/actions/floor-plan";
import { formatDate, formatMoney, paymentMethodLabel } from "../../../../../backend/staff-format";
import { dietaryLabel, tableTypeLabel } from "../../../../../lib/reservation-preferences";
import { formatDurationLabel } from "../../../../../lib/reservation-duration";

export const metadata = { title: "Ficha de reserva | Taipei" };

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-stone-300/80 bg-cream px-3.5 py-2.5 text-sm text-stone-800 outline-none focus:border-red-700 focus:ring-4 focus:ring-red-700/15";

// Campos de solo lectura: parecen un formulario, se pueden seleccionar y copiar, pero no se editan aquí
function ReadOnlyField({ id, label, value, multiline = false }) {
  const Control = multiline ? "textarea" : "input";
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-stone-700">
        {label}
      </label>
      <Control
        id={id}
        readOnly
        value={value}
        {...(multiline ? { rows: 3 } : { type: "text" })}
        className={`${fieldClass} ${multiline ? "resize-none" : ""}`}
      />
    </div>
  );
}

function getVersionNote(floorPlan) {
  if (!floorPlan.fromHistory || !floorPlan.savedAt) {
    return null;
  }
  const savedDay = formatDate(floorPlan.savedAt.slice(0, 10));
  return floorPlan.earliestFallback
    ? `Plano más antiguo guardado (${savedDay}); esta reserva es anterior.`
    : `Plano del local vigente en esa fecha (guardado el ${savedDay}).`;
}

export default async function ReservationSheetPage({ params }) {
  const { id } = await params;
  const reservation = await getStaffReservation(id);

  if (!reservation) {
    notFound();
  }

  // El plano de la fecha de la reserva, no el de hoy: si el local lo cambia, las reservas pasadas conservan el suyo
  const floorPlan = await getFloorPlanForDate(reservation.date);

  const tableValue = reservation.tableNumber
    ? `Mesa ${reservation.tableNumber}${reservation.tableCapacity ? ` · hasta ${reservation.tableCapacity} pers.` : ""}`
    : tableTypeLabel(reservation.tableType);

  return (
    <main className="mx-auto w-full max-w-[90rem] px-[2%] sm:px-0">
      <StaffLink href="/staff/reservations" className="text-sm text-red-700 hover:underline">
        Volver a reservas
      </StaffLink>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">Ficha de la reserva</p>
          <h1 className="text-[clamp(1.4rem,3vw,2rem)] text-stone-900">Reserva #{reservation.id}</h1>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <ReservationBadge status={reservation.status} />
          {reservation.isPast ? null : (
            <StaffLink
              href={`/staff/reservations/${reservation.id}`}
              className="inline-flex min-h-11 items-center rounded-xl bg-red-800 px-5 text-sm font-medium text-white transition hover:bg-red-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/30"
            >
              Editar reserva
            </StaffLink>
          )}
        </div>
      </div>

      {reservation.isPast ? <PastReservationNotice className="mt-4" /> : null}

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6">
        <section aria-labelledby="sheet-data-title" className="rounded-2xl border border-stone-200 bg-cream-light p-4 sm:p-5 lg:col-span-7">
          <h2 id="sheet-data-title" className="text-base font-semibold text-stone-900">
            Datos de la reserva
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <ReadOnlyField id="sheet-guest" label="Cliente" value={reservation.guestName} />
            <ReadOnlyField id="sheet-email" label="Correo" value={reservation.guestEmail} />
            <ReadOnlyField id="sheet-date" label="Fecha" value={formatDate(reservation.date)} />
            <ReadOnlyField id="sheet-time" label="Hora" value={reservation.time} />
            <ReadOnlyField
              id="sheet-duration"
              label="Duración"
              value={reservation.durationMinutes ? formatDurationLabel(reservation.durationMinutes) : "—"}
            />
            <ReadOnlyField id="sheet-people" label="Personas" value={String(reservation.people)} />
            <ReadOnlyField id="sheet-table" label="Mesa" value={tableValue} />
            <ReadOnlyField id="sheet-dietary" label="Preferencia alimentaria" value={dietaryLabel(reservation.dietaryNote)} />
            <ReadOnlyField id="sheet-payment" label="Pago" value={paymentMethodLabel(reservation.paymentMethod)} />
            <ReadOnlyField id="sheet-total" label="Total" value={formatMoney(reservation.total)} />
            <div className="sm:col-span-2">
              <ReadOnlyField id="sheet-notes" label="Notas del cliente" value={reservation.notes || "Sin notas"} multiline />
            </div>
            {reservation.kitchenNote ? (
              <div className="sm:col-span-2">
                <ReadOnlyField id="sheet-kitchen" label="Nota para cocina" value={reservation.kitchenNote} multiline />
              </div>
            ) : null}
          </div>

          <h3 className="mt-6 text-sm font-semibold text-stone-900">Pedido</h3>
          {reservation.items.length === 0 ? (
            <p className="mt-2 text-sm text-stone-600">Sin platos en esta reserva.</p>
          ) : (
            <ul className="mt-2 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-cream px-3.5">
              {reservation.items.map((item) => (
                <li key={`${item.dishId || item.name}-${item.quantity}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 truncate text-stone-700">
                    {item.quantity} × {item.name}
                  </span>
                  <span className="shrink-0 font-medium tabular-nums text-stone-800">{formatMoney(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="lg:col-span-5">
          <TableLocationMap tables={floorPlan.tables} planUrl={floorPlan.planUrl} versionNote={getVersionNote(floorPlan)} selectedTableId={reservation.tableId} reservedTableNumber={reservation.tableNumber} />
        </div>
      </div>
    </main>
  );
}
