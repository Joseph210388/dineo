"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HiOutlineClipboardList } from "react-icons/hi";
import SearchInput from "../search-input/search-input";
import DataTable from "../data-table/data-table";
import { ReservationBadge } from "./status-badge";
import StaffLink from "./staff-link";
import { searchStaffReservationsAction } from "../../backend/actions/staff";
import { formatDate, formatMoney, paymentMethodLabel } from "../../backend/staff-format";

const STATUSES = [
  { id: "", label: "Todas" },
  { id: "pending", label: "Pendientes" },
  { id: "confirmed", label: "Confirmadas" },
  { id: "completed", label: "Completadas" },
  { id: "cancelled", label: "Canceladas" },
];

const dateInputClass =
  "min-h-11 rounded-xl border border-stone-300 bg-cream-light px-3 py-2 text-sm text-stone-800 outline-none focus:border-red-700 focus:ring-4 focus:ring-red-700/15";

const iconButtonClass =
  "inline-flex h-11 w-11 items-center justify-center rounded-lg border border-stone-300 text-stone-700 transition hover:border-red-700 hover:text-red-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20 sm:h-9 sm:w-9";

// Cada dato tiene su propia columna; la ficha lleva a la página de detalle con el plano
function getReservationColumns() {
  return [
    {
      key: "guest",
      header: "Cliente",
      cell: (reservation) => <span className="font-medium text-stone-800">{reservation.guestName}</span>,
    },
    {
      key: "email",
      header: "Correo",
      hideBelow: "md",
      cell: (reservation) => <span className="text-stone-600">{reservation.guestEmail}</span>,
    },
    {
      key: "date",
      header: "Fecha",
      cell: (reservation) => <span className="whitespace-nowrap text-stone-700">{formatDate(reservation.date)}</span>,
    },
    {
      key: "time",
      header: "Hora",
      cell: (reservation) => <span className="whitespace-nowrap tabular-nums text-stone-700">{reservation.time}</span>,
    },
    {
      key: "people",
      header: "Personas",
      cell: (reservation) => <span className="tabular-nums text-stone-700">{reservation.people}</span>,
    },
    { key: "payment", header: "Pago", hideBelow: "lg", cell: (reservation) => <span className="text-stone-600">{paymentMethodLabel(reservation.paymentMethod)}</span> },
    { key: "total", header: "Total", cell: (reservation) => <span className="whitespace-nowrap font-medium tabular-nums text-stone-800">{formatMoney(reservation.total)}</span> },
    { key: "status", header: "Estado", cell: (reservation) => <ReservationBadge status={reservation.status} /> },
    {
      key: "sheet",
      header: "Ficha",
      headerClassName: "text-center",
      cell: (reservation) => (
        <div className="flex justify-center">
          <StaffLink
            href={`/staff/reservations/${reservation.id}/ficha`}
            className={iconButtonClass}
            title="Ver ficha"
            aria-label={`Ver ficha de la reserva de ${reservation.guestName}`}
          >
            <HiOutlineClipboardList className="h-5 w-5" aria-hidden />
          </StaffLink>
        </div>
      ),
    },
  ];
}

/**
 * Historial de reservas: busca en TODO el histórico (cualquier mes o año) con filtros
 * y paginación en el servidor, así no se descargan miles de filas.
 */
export default function StaffReservationsBoard() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [result, setResult] = useState({ rows: [], total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const requestId = useRef(0);
  const columns = useMemo(() => getReservationColumns(), []);

  // Esperamos a que se deje de escribir para no lanzar una consulta por tecla
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Al cambiar cualquier filtro volvemos a la primera página
  useEffect(() => {
    setPageNumber(1);
  }, [debouncedQuery, status, from, to, pageSize]);

  useEffect(() => {
    const current = ++requestId.current;
    setIsLoading(true);
    setError("");
    searchStaffReservationsAction({ query: debouncedQuery, status, from, to, page: pageNumber, pageSize })
      .then((data) => {
        // Ignoramos respuestas viejas si ya se lanzó otra búsqueda
        if (current === requestId.current) {
          setResult(data);
        }
      })
      .catch((reason) => {
        console.error("Historial de reservas:", reason);
        if (current === requestId.current) {
          setError("No se pudo cargar el historial. Inténtalo de nuevo.");
        }
      })
      .finally(() => {
        if (current === requestId.current) {
          setIsLoading(false);
        }
      });
  }, [debouncedQuery, status, from, to, pageNumber, pageSize]);

  const paginator = useMemo(
    () => ({
      visible: result.rows,
      paginationProps: {
        page: pageNumber,
        totalPages: Math.max(1, Math.ceil(result.total / pageSize)),
        total: result.total,
        pageSize,
        onPageChange: setPageNumber,
        onPageSizeChange: setPageSize,
      },
    }),
    [result, pageNumber, pageSize]
  );

  const hasFilters = Boolean(query || status || from || to);

  function clearFilters() {
    setQuery("");
    setDebouncedQuery("");
    setStatus("");
    setFrom("");
    setTo("");
  }

  return (
    <section className="mt-5" aria-label="Historial de reservas">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:max-w-md sm:flex-1">
          <SearchInput
            value={query}
            onChange={setQuery}
            label="Buscar reserva"
            placeholder="Nombre o correo del cliente"
          />
        </div>
        <label className="flex flex-col gap-1 text-xs font-medium text-stone-600">
          Desde
          <input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} className={dateInputClass} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-stone-600">
          Hasta
          <input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} className={dateInputClass} />
        </label>
        {hasFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="min-h-11 rounded-xl border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:border-red-700 hover:text-red-800"
          >
            Limpiar filtros
          </button>
        ) : null}
      </div>

      <div role="group" aria-label="Filtrar por estado" className="mt-3 flex flex-wrap gap-2">
        {STATUSES.map((item) => (
          <button
            key={item.id || "all"}
            type="button"
            onClick={() => setStatus(item.id)}
            aria-pressed={status === item.id}
            className={`min-h-11 rounded-full px-3.5 py-1.5 text-xs font-medium focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/25 sm:min-h-9 ${
              status === item.id
                ? "bg-red-700 text-white"
                : "bg-cream-light text-stone-600 ring-1 ring-stone-200 hover:ring-red-700"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? (
        <p role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800">
          {error}
        </p>
      ) : result.total === 0 && !isLoading ? (
        <p className="mt-4 rounded-2xl border border-dashed border-stone-300 bg-cream-light px-4 py-8 text-center text-sm text-stone-600">
          {hasFilters ? "Nada coincide. Prueba otros filtros o límpialos." : "Todavía no hay reservas."}
        </p>
      ) : (
        <div className={`mt-4 transition-opacity ${isLoading ? "opacity-60" : ""}`} aria-busy={isLoading}>
          <DataTable
            caption="Historial de reservas"
            columns={columns}
            paginator={paginator}
          />
        </div>
      )}
    </section>
  );
}
