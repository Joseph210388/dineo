"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HiOutlineClipboardList } from "react-icons/hi";
import SearchInput from "../search-input/search-input";
import DataTable from "../data-table/data-table";
import { ReservationBadge } from "./status-badge";
import StaffLink from "./staff-link";
import IconButton from "../icon-button/icon-button";
import DateRangePicker from "../date-range-picker/date-range-picker";
import MultiSelectDropdown from "../multi-select-dropdown/multi-select-dropdown";
import { searchStaffReservationsAction } from "../../backend/actions/staff";
import { formatDate, formatMoney, paymentMethodLabel } from "../../backend/staff-format";

const STATUS_OPTIONS = [
  { id: "pending", label: "Pendientes" },
  { id: "confirmed", label: "Confirmadas" },
  { id: "completed", label: "Completadas" },
  { id: "cancelled", label: "Canceladas" },
];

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
          <IconButton
            as={StaffLink}
            href={`/staff/reservations/${reservation.id}/ficha`}
            label={`Ver ficha de la reserva de ${reservation.guestName}`}
            title="Ver ficha"
          >
            <HiOutlineClipboardList aria-hidden />
          </IconButton>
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
  const [statuses, setStatuses] = useState([]);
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
  }, [debouncedQuery, statuses, from, to, pageSize]);

  useEffect(() => {
    const current = ++requestId.current;
    setIsLoading(true);
    setError("");
    searchStaffReservationsAction({ query: debouncedQuery, statuses, from, to, page: pageNumber, pageSize })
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
  }, [debouncedQuery, statuses, from, to, pageNumber, pageSize]);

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

  const hasFilters = Boolean(query || statuses.length || from || to);

  function clearFilters() {
    setQuery("");
    setDebouncedQuery("");
    setStatuses([]);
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
        <DateRangePicker
          label="Fechas"
          value={{ from, to }}
          onChange={(range) => {
            setFrom(range.from);
            setTo(range.to);
          }}
          className="w-full sm:w-72"
        />
        <MultiSelectDropdown
          label="Estado"
          options={STATUS_OPTIONS}
          value={statuses}
          onChange={setStatuses}
          emptyLabel="Todos los estados"
          className="w-full sm:w-56"
        />
        {hasFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-xl border border-stone-300 px-4 py-3 text-sm font-medium text-stone-700 hover:border-red-700 hover:text-red-800"
          >
            Limpiar filtros
          </button>
        ) : null}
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
