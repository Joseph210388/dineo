"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { HiOutlinePlus } from "react-icons/hi";
import ConfirmPopup from "../popup/confirm-popup";
import { toast } from "../../lib/toast";
import StaffNewReservationPopup from "./staff-new-reservation-popup";
import DateNavigator, { getTodayIso } from "./reservations/date-navigator";
import StatsStrip from "./reservations/stats-strip";
import FloorPlan from "./reservations/floor-plan";
import DayReservationsTable from "./reservations/day-reservations-table";
import {
  deleteReservationAction,
  getStaffNewReservationCatalogAction,
} from "../../backend/actions/staff";

const TABS = [
  { id: "day", label: "Día" },
  { id: "history", label: "Historial" },
];

function formatLongDate(isoDate) {
  const date = new Date(`${isoDate}T12:00:00`);
  return new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export default function StaffReservationsDayBoard({ date, isPastDay = false, stats, tables, planUrl = null, reservations, history }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("day");
  const [popupOpen, setPopupOpen] = useState(false);
  const [reservationToDelete, setReservationToDelete] = useState(null);
  const [todayIso, setTodayIso] = useState("");
  const [catalog, setCatalog] = useState({ customers: [], dishes: [] });
  const [catalogStatus, setCatalogStatus] = useState("idle");

  // «Hoy» se calcula en el navegador para no depender de la zona horaria del servidor
  useEffect(() => {
    setTodayIso(getTodayIso());
  }, []);

  const activeCount = useMemo(
    () => reservations.filter((item) => item.status !== "cancelled").length,
    [reservations]
  );

  function goToDate(nextDate) {
    router.push(`/staff/reservations?date=${nextDate}`);
  }

  async function openNewReservation() {
    setPopupOpen(true);
    if (catalogStatus === "ready" || catalogStatus === "loading") return;
    setCatalogStatus("loading");
    try {
      const data = await getStaffNewReservationCatalogAction();
      setCatalog({
        customers: Array.isArray(data?.customers) ? data.customers : [],
        dishes: Array.isArray(data?.dishes) ? data.dishes : [],
      });
      setCatalogStatus("ready");
    } catch (error) {
      console.error("Catálogo nueva reserva:", error);
      setCatalog({ customers: [], dishes: [] });
      setCatalogStatus("error");
    }
  }

  async function handleDelete() {
    if (!reservationToDelete) return;
    const data = new FormData();
    data.set("id", reservationToDelete.id);
    try {
      await deleteReservationAction(data);
      toast.success("Reserva eliminada");
      setReservationToDelete(null);
      router.refresh();
    } catch (error) {
      // Dejamos el popup abierto para que se vea que no se borró y se pueda reintentar
      console.error("Eliminar reserva:", error);
      toast.error("No se pudo eliminar la reserva");
    }
  }

  // Flechas, Inicio y Fin mueven la selección entre pestañas (patrón ARIA de tabs)
  function handleTabKeyDown(event) {
    const index = TABS.findIndex((tab) => tab.id === activeTab);
    const lastIndex = TABS.length - 1;
    const nextIndex = {
      ArrowRight: index === lastIndex ? 0 : index + 1,
      ArrowLeft: index === 0 ? lastIndex : index - 1,
      Home: 0,
      End: lastIndex,
    }[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    setActiveTab(TABS[nextIndex].id);
    document.getElementById(`reservations-tab-${TABS[nextIndex].id}`)?.focus();
  }

  return (
    <div className="mx-auto w-full max-w-7xl">
      {/* Cabecera: la fecha manda; a la derecha, moverse de día y la acción principal */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          {activeTab === "day" ? (
            <>
              <p className="text-xs font-medium uppercase tracking-wide text-stone-600">
                {date === todayIso ? "Hoy" : "Día seleccionado"}
              </p>
              <h2 className="mt-0.5 text-[clamp(1.35rem,3vw,1.75rem)] font-semibold leading-tight text-stone-900 first-letter:uppercase">
                {formatLongDate(date)}
              </h2>
            </>
          ) : (
            <>
              <p className="text-xs font-medium uppercase tracking-wide text-stone-600">Todas las fechas</p>
              <h2 className="mt-0.5 text-[clamp(1.35rem,3vw,1.75rem)] font-semibold leading-tight text-stone-900">
                Historial de reservas
              </h2>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === "day" ? <DateNavigator date={date} todayIso={todayIso} onChange={goToDate} /> : null}
          <button
            type="button"
            onClick={openNewReservation}
            disabled={isPastDay}
            title={isPastDay ? "No se pueden crear reservas en una fecha pasada" : undefined}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-red-800 px-4 text-sm font-semibold text-white shadow-sm hover:bg-red-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/30 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
          >
            <HiOutlinePlus className="h-4 w-4" aria-hidden />
            Nueva reserva
          </button>
        </div>
      </div>

      {/* Pestañas: separan «lo de hoy» del historial para no apilar todo en una sola página larga */}
      <div role="tablist" aria-label="Vista de reservas" onKeyDown={handleTabKeyDown} className="mt-5 flex gap-1 border-b border-stone-300">
        {TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`reservations-tab-${tab.id}`}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              aria-controls={`reservations-panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`-mb-px min-h-11 border-b-2 px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20 ${
                selected
                  ? "border-red-800 text-red-800"
                  : "border-transparent text-stone-600 hover:text-stone-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id="reservations-panel-day"
        aria-labelledby="reservations-tab-day"
        hidden={activeTab !== "day"}
        className="mt-5 space-y-5"
      >
        <StatsStrip stats={stats} />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:items-start">
          <DayReservationsTable
            reservations={reservations}
            activeCount={activeCount}
            isPast={isPastDay}
            onNew={openNewReservation}
            onDelete={setReservationToDelete}
            onShowHistory={() => setActiveTab("history")}
          />
          <div className="xl:sticky xl:top-20">
            <FloorPlan tables={tables} planUrl={planUrl} />
          </div>
        </div>
      </div>

      <div
        role="tabpanel"
        id="reservations-panel-history"
        aria-labelledby="reservations-tab-history"
        hidden={activeTab !== "history"}
      >
        {history}
      </div>

      <ConfirmPopup
        isOpen={Boolean(reservationToDelete)}
        title="¿Seguro que quieres eliminar esta reserva?"
        description="Esta acción no se puede deshacer."
        itemName={
          reservationToDelete
            ? `${reservationToDelete.guestName} · ${reservationToDelete.timeRangeLabel || reservationToDelete.time}`
            : ""
        }
        confirmLabel="Eliminar reserva"
        onCancel={() => setReservationToDelete(null)}
        onConfirm={handleDelete}
      />

      <StaffNewReservationPopup
        isOpen={popupOpen}
        catalogLoading={catalogStatus === "loading"}
        catalogError={catalogStatus === "error"}
        customers={catalog.customers}
        dishes={catalog.dishes}
        tables={tables}
        defaultDate={date}
        onCreated={() => {
          router.refresh();
        }}
        onClose={() => {
          setPopupOpen(false);
          router.refresh();
        }}
      />
    </div>
  );
}
