import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "../../../backend/auth";
import { getReservationsByUser } from "../../../backend/actions/reservation";
import { loadFloorPlanForDate } from "../../../backend/floor-plan-data";
import LocationMap from "../../../components/location-map/location-map";
import ReservationCard from "../../../components/reservations/reservation-card";
import TableLocationMap from "../../../components/staff/reservations/table-location-map";
import { SITE } from "../../../lib/site-info";

export const metadata = { title: "Tu reserva | Taipei" };

export default async function ReservationDetailPage({ params }) {
  const { id } = await params;
  // La lista solo trae las reservas de quien ha iniciado sesión: un id ajeno da 404
  const reservation = (await getReservationsByUser()).find((item) => item._id === id);
  if (!reservation) {
    notFound();
  }

  const [user, floorPlan] = await Promise.all([
    getCurrentUser(),
    loadFloorPlanForDate(reservation.reservationDate),
  ]);
  const guestFallback = [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() || "Cliente";

  return (
    <div className="min-h-[calc(100svh-8rem)] bg-cream px-[4%] py-8 sm:py-10 md:px-[5%]">
      <div className="mx-auto w-full max-w-6xl">
        <Link href="/reservation" className="inline-flex min-h-11 items-center text-sm font-semibold text-red-800 hover:underline">
          ← Volver a Reservas
        </Link>

        <div className="mt-3 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          <div className="min-w-0 lg:col-span-7">
            <ReservationCard reservation={reservation} guestFallback={guestFallback} />
          </div>
          <div className="min-w-0 space-y-5 lg:col-span-5">
            <TableLocationMap
              tables={floorPlan.tables}
              planUrl={floorPlan.planUrl}
              selectedTableId={reservation.tableId}
              selectedTag="Tu mesa"
            />

            <section aria-labelledby="location-title" className="rounded-2xl border border-stone-200 bg-cream-light p-4 sm:p-5">
              <h2 id="location-title" className="text-base font-semibold text-stone-900">
                Cómo llegar
              </h2>
              <p className="mt-0.5 text-sm text-stone-600">
                {SITE.address}, {SITE.city}
              </p>
              <LocationMap className="mt-3 h-56" />
              <a
                href={SITE.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-red-800 hover:underline"
              >
                Abrir en Google Maps
              </a>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
