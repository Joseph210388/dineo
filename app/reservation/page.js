"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { HiOutlinePhone, HiOutlineShieldCheck } from "react-icons/hi";
import { useAuth } from "../../components/auth-provider";
import { getReservationsByUser } from "../../backend/actions/reservation";
import { isUpcomingReservation } from "../../lib/reservation-summary";
import { SITE } from "../../lib/site-info";
import ReservationAside from "../../components/cart/reservation-aside";
import ReservationList from "../../components/reservations/reservation-list";

export default function Reservation() {
  const { user, isLoaded } = useAuth();
  const userId = user?.id;
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("upcoming");
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const guestFallback = useMemo(
    () => [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() || "Cliente",
    [user?.firstName, user?.lastName]
  );

  useEffect(() => {
    async function fetchReservations() {
      setLoading(true);
      setLoadError(false);
      try {
        const list = await getReservationsByUser();
        setReservations(Array.isArray(list) ? list : []);
      } catch (error) {
        console.error("Error al obtener las reservas del usuario:", error);
        setReservations([]);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    }

    if (userId) {
      fetchReservations();
    } else if (isLoaded) {
      setLoading(false);
      setReservations([]);
    }
  }, [userId, isLoaded, attempt]);

  // Llegan de la más lejana a la más antigua: en «Próximas» interesa ver primero la más cercana
  const upcoming = useMemo(() => reservations.filter(isUpcomingReservation).reverse(), [reservations]);
  const history = useMemo(() => reservations.filter((item) => !isUpcomingReservation(item)), [reservations]);

  const visible = tab === "upcoming" ? upcoming : history;

  if (isLoaded && !user) {
    return (
      <div className="bg-cream px-[4%] py-16 text-center md:px-[6%]">
        <h1 className="text-2xl font-semibold text-stone-900">Tus reservas</h1>
        <p className="mt-2 text-stone-600">Inicia sesión para ver próximas reservas e historial.</p>
        <Link
          href="/food"
          className="mt-6 inline-flex rounded-xl bg-red-800 px-5 py-3 text-sm font-semibold text-white hover:bg-red-900"
        >
          Ir a la carta
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-cream min-h-[calc(100svh-8rem)] px-[4%] py-8 sm:py-10 md:px-[5%] lg:px-[4%] xl:px-[3%]">
      <div className="grid w-full grid-cols-1 gap-6 xl:items-start xl:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)] xl:gap-8">
        <div className="min-w-0">
          <header className="w-full">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-red-800/80">
              Expediente gastronómico · Taipei
            </p>
            <h1 className="mt-2 text-[clamp(1.6rem,3.5vw,2.4rem)] font-semibold leading-tight text-stone-900">
              Reservas
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-stone-600 sm:text-base">
              {guestFallback}, pulsa una reserva para ver el pedido, la factura y dónde está tu mesa.
            </p>
          </header>

          <div className="mt-6 flex w-full flex-col gap-3 rounded-2xl border border-red-800/20 bg-white/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex items-start gap-2.5">
              <HiOutlineShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-red-800" aria-hidden />
              <p className="text-sm text-stone-600">
                Política de garantía: una vez confirmada, la reserva no se puede editar desde la web.
                Si necesitas ayuda, llama a recepción.
              </p>
            </div>
            <a
              href={`tel:${SITE.phone}`}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-red-800/30 bg-cream px-3 py-2 text-xs font-semibold uppercase tracking-wide text-red-900 transition hover:bg-red-50"
            >
              <HiOutlinePhone className="h-4 w-4" aria-hidden />
              Llamar a recepción
            </a>
          </div>

          <div className="mt-8 border-b border-stone-200">
            <nav className="flex gap-1 sm:gap-4" aria-label="Secciones de reservas">
              <button
                type="button"
                onClick={() => setTab("upcoming")}
                aria-pressed={tab === "upcoming"}
                className={`min-h-11 border-b-2 px-2 pb-1 text-xs font-semibold uppercase tracking-wide transition sm:text-sm ${
                  tab === "upcoming"
                    ? "border-red-800 text-red-900"
                    : "border-transparent text-stone-600 hover:text-stone-900"
                }`}
              >
                Próximas reservas ({upcoming.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("history")}
                aria-pressed={tab === "history"}
                className={`min-h-11 border-b-2 px-2 pb-1 text-xs font-semibold uppercase tracking-wide transition sm:text-sm ${
                  tab === "history"
                    ? "border-red-800 text-red-900"
                    : "border-transparent text-stone-600 hover:text-stone-900"
                }`}
              >
                Historial ({history.length})
              </button>
            </nav>
          </div>

          <div className="mt-6 space-y-5">
            {loading ? (
              <p className="rounded-2xl border border-dashed border-stone-300 bg-white/70 px-4 py-10 text-center text-sm text-stone-500">
                Cargando reservas…
              </p>
            ) : loadError ? (
              // Un fallo no puede parecer «no tienes reservas»
              <div role="alert" className="rounded-2xl border border-red-200 bg-white px-4 py-12 text-center">
                <p className="text-sm text-stone-700">No hemos podido cargar tus reservas. No se ha perdido nada.</p>
                <button
                  type="button"
                  onClick={() => setAttempt((value) => value + 1)}
                  className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-red-800 px-5 text-sm font-semibold text-white hover:bg-red-900"
                >
                  Reintentar
                </button>
              </div>
            ) : visible.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white/70 px-4 py-12 text-center">
                <p className="text-sm text-stone-500">
                  {tab === "upcoming"
                    ? "No tienes próximas reservas desde hoy."
                    : "Aún no hay visitas en el historial."}
                </p>
                <Link
                  href="/food"
                  className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-red-800 px-4 text-sm font-semibold text-white hover:bg-red-900"
                >
                  Reservar desde la carta
                </Link>
              </div>
            ) : (
              <ReservationList reservations={visible} />
            )}
          </div>
        </div>

        <ReservationAside />
      </div>
    </div>
  );
}
