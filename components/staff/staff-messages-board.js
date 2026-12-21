"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { HiOutlineEye, HiOutlineMail, HiOutlineTrash } from "react-icons/hi";
import {
  deleteContactMessageAction,
  setContactMessageReadAction,
} from "../../backend/actions/contact";
import SearchInput from "../search-input/search-input";
import DataTable from "../data-table/data-table";
import ConfirmPopup from "../popup/confirm-popup";
import Popup from "../popup/popup";
import { matchesSearch, TABLE_PAGE_SIZE } from "../../lib/search-text";
import { usePaginator } from "../../lib/use-paginator";
import { toast } from "../../lib/toast";

const FILTERS = [
  { id: "all", label: "Todos" },
  { id: "unread", label: "Sin leer" },
];

// Hora fija de Madrid para que servidor y navegador pinten lo mismo
const dateTimeFormat = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Madrid",
});

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 transition hover:border-red-700 hover:text-red-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20";

function StatusPill({ isRead }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
        isRead ? "bg-stone-200 text-stone-700" : "bg-red-100 text-red-800"
      }`}
    >
      {isRead ? "Leído" : "Nuevo"}
    </span>
  );
}

export default function StaffMessagesBoard({ messages }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [openMessage, setOpenMessage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const unreadCount = messages.filter((item) => !item.isRead).length;

  const filtered = useMemo(
    () =>
      messages.filter(
        (item) =>
          (filter === "all" || !item.isRead) &&
          matchesSearch(`${item.name} ${item.email} ${item.message}`, query)
      ),
    [filter, messages, query]
  );

  const page = usePaginator(filtered, TABLE_PAGE_SIZE);

  // Abrir un mensaje lo marca como leído; router.refresh actualiza también la insignia del menú
  async function openAndMarkRead(item) {
    setOpenMessage(item);
    if (!item.isRead) {
      await setContactMessageReadAction({ id: item.id, isRead: true });
      router.refresh();
    }
  }

  async function markUnread(item) {
    await setContactMessageReadAction({ id: item.id, isRead: false });
    setOpenMessage(null);
    router.refresh();
  }

  async function handleDelete() {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    try {
      await deleteContactMessageAction({ id: deleteTarget.id });
      setDeleteTarget(null);
      setOpenMessage(null);
      toast.success("Mensaje eliminado");
      router.refresh();
    } catch {
      toast.error("No se pudo eliminar el mensaje");
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    {
      key: "date",
      header: "Recibido",
      cell: (item) => <span className="whitespace-nowrap text-stone-600">{dateTimeFormat.format(new Date(item.createdAt))}</span>,
    },
    {
      key: "name",
      header: "Nombre",
      cell: (item) => (
        <div className="min-w-0">
          <p className={`truncate text-stone-800 ${item.isRead ? "font-medium" : "font-semibold"}`}>{item.name}</p>
          <p className="truncate text-xs text-stone-600 xl:hidden">{item.email}</p>
        </div>
      ),
    },
    { key: "email", header: "Correo", hideBelow: "xl", cell: (item) => <span className="text-stone-600">{item.email}</span> },
    {
      key: "message",
      header: "Mensaje",
      hideBelow: "md",
      cell: (item) => <p className="line-clamp-1 max-w-xs text-stone-600">{item.message}</p>,
    },
    { key: "status", header: "Estado", cell: (item) => <StatusPill isRead={item.isRead} /> },
    {
      key: "actions",
      header: "Acciones",
      cell: (item) => (
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => openAndMarkRead(item)} className={iconButtonClass} title="Leer mensaje" aria-label={`Leer mensaje de ${item.name}`}>
            <HiOutlineEye className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(item)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-700 transition hover:bg-red-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20"
            title="Eliminar mensaje"
            aria-label={`Eliminar mensaje de ${item.name}`}
          >
            <HiOutlineTrash className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="w-full max-w-xl">
          <SearchInput value={query} onChange={setQuery} label="Buscar mensaje" placeholder="Nombre, correo o texto" />
        </div>
        <div className="flex gap-2" role="group" aria-label="Filtrar mensajes">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
              className={`min-h-11 rounded-xl border px-4 text-sm font-medium transition focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20 ${
                filter === item.id
                  ? "border-red-800 bg-red-800 text-white"
                  : "border-stone-200 bg-cream-light text-stone-700 hover:border-red-700"
              }`}
            >
              {item.label}
              {item.id === "unread" ? ` (${unreadCount})` : ""}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 text-sm text-stone-600">
        {page.total} mensajes · página {page.page} de {page.totalPages}
      </p>

      {page.total === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-stone-300 bg-cream-light px-4 py-8 text-center text-sm text-stone-600">
          {filter === "unread" && !query ? "No tienes mensajes sin leer." : "Ningún mensaje coincide con la búsqueda."}
        </p>
      ) : (
        <DataTable className="mt-4" caption="Mensajes de contacto" columns={columns} paginator={page} />
      )}

      <Popup
        isOpen={Boolean(openMessage)}
        onClose={() => setOpenMessage(null)}
        title="Mensaje de contacto"
        headerTone="brand"
        maxWidthClass="max-w-xl"
        panelClassName="px-5 pb-6 pt-5 sm:px-7"
      >
        {openMessage ? (
          <div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-600">Nombre</dt>
                <dd className="mt-0.5 font-medium text-stone-900">{openMessage.name}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-600">Recibido</dt>
                <dd className="mt-0.5 text-stone-900">{dateTimeFormat.format(new Date(openMessage.createdAt))}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-stone-600">Correo</dt>
                <dd className="mt-0.5 break-all text-stone-900">{openMessage.email}</dd>
              </div>
            </dl>

            {/* whitespace-pre-wrap respeta los saltos de línea que escribió la persona */}
            <p className="mt-4 whitespace-pre-wrap break-words rounded-2xl bg-cream p-4 text-sm leading-relaxed text-stone-800">
              {openMessage.message}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => markUnread(openMessage)}
                className="min-h-11 rounded-xl border border-stone-300 px-4 text-sm font-medium text-stone-700 transition hover:bg-cream focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20"
              >
                Marcar sin leer
              </button>
              <a
                href={`mailto:${openMessage.email}?subject=${encodeURIComponent("Re: tu mensaje a Taipei")}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-red-800 px-5 text-sm font-medium text-white transition hover:bg-red-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/30"
              >
                <HiOutlineMail className="h-4 w-4" aria-hidden />
                Responder
              </a>
            </div>
          </div>
        ) : null}
      </Popup>

      <ConfirmPopup
        isOpen={Boolean(deleteTarget)}
        title="¿Eliminar este mensaje?"
        description="Se borrará para siempre. No se puede deshacer."
        itemName={deleteTarget ? `${deleteTarget.name} · ${deleteTarget.email}` : ""}
        confirmLabel={deleting ? "Eliminando…" : "Eliminar mensaje"}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
