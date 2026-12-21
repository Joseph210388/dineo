"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import { createDishAction, deleteDishAction, getStaffDish, updateDishAction } from "../../backend/actions/staff";
import { formatMoney } from "../../backend/staff-format";
import Popup from "../popup/popup";
import ConfirmPopup from "../popup/confirm-popup";
import SearchInput from "../search-input/search-input";
import Pagination from "../pagination/pagination";
import DataTable from "../data-table/data-table";
import ViewToggle from "../view-toggle/view-toggle";
import DishForm from "./dish-form";
import { matchesSearch, MENU_PAGE_SIZE, TABLE_PAGE_SIZE } from "../../lib/search-text";
import { usePaginator } from "../../lib/use-paginator";

const VIEW_KEY = "taipei_staff_dishes_view";
const GRID_SIZE_OPTIONS = [4, 8, 12, 24];

// Estado de disponibilidad: mismo texto y color en cuadro y en tabla
function DishStatus({ dish }) {
  return (
    <p className={`text-xs font-medium ${dish.isAvailable ? "text-emerald-700" : "text-stone-600"}`}>
      {dish.isAvailable ? "En carta" : "Oculto"}
    </p>
  );
}

const iconButtonClass =
  "inline-flex h-11 w-11 items-center justify-center rounded-lg border transition focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20 sm:h-9 sm:w-9";

// Las columnas necesitan los manejadores del tablero, por eso se construyen con una función
function getDishColumns({ onEdit, onDelete }) {
  return [
    {
      key: "image",
      header: "Foto",
      headerClassName: "w-20",
      cell: (dish) => <img src={dish.image} alt="" className="h-12 w-12 rounded-lg object-cover" />,
    },
    {
      key: "name",
      header: "Plato",
      cell: (dish) => (
        <div className="min-w-0">
          <p className="font-medium text-stone-800">{dish.name}</p>
          <p className="text-xs text-stone-600 md:hidden">{dish.category}</p>
        </div>
      ),
    },
    { key: "category", header: "Categoría", hideBelow: "md", cell: (dish) => <span className="text-stone-600">{dish.category}</span> },
    { key: "price", header: "Precio", cell: (dish) => <span className="text-stone-800">{formatMoney(dish.price)}</span> },
    { key: "status", header: "Estado", cell: (dish) => <DishStatus dish={dish} /> },
    {
      key: "actions",
      header: "Acciones",
      headerClassName: "text-center",
      cell: (dish) => (
        <div className="flex items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => onEdit(dish)}
            className={`${iconButtonClass} border-stone-300 text-stone-700 hover:border-red-700 hover:text-red-800`}
            title="Editar plato"
            aria-label={`Editar ${dish.name}`}
          >
            <HiOutlinePencil className="h-5 w-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => onDelete(dish)}
            className={`${iconButtonClass} border-red-200 text-red-700 hover:bg-red-50`}
            title="Eliminar plato"
            aria-label={`Eliminar ${dish.name}`}
          >
            <HiOutlineTrash className="h-5 w-5" aria-hidden />
          </button>
        </div>
      ),
    },
  ];
}

export default function DishBoard({ dishes, catalogs }) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState("list");
  const [query, setQuery] = useState("");
  const [editingDish, setEditingDish] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [dishToDelete, setDishToDelete] = useState(null);

  const filtered = useMemo(() => {
    return dishes.filter((dish) =>
      matchesSearch(`${dish.name} ${dish.category}`, query)
    );
  }, [dishes, query]);

  const pageSize = viewMode === "grid" ? MENU_PAGE_SIZE : TABLE_PAGE_SIZE;
  const page = usePaginator(filtered, pageSize);

  useEffect(() => {
    const saved = window.localStorage.getItem(VIEW_KEY);
    if (saved === "grid" || saved === "list") {
      setViewMode(saved);
    }
  }, []);

  function changeView(nextView) {
    setViewMode(nextView);
    window.localStorage.setItem(VIEW_KEY, nextView);
  }

  const dishColumns = getDishColumns({ onEdit: openDish, onDelete: setDishToDelete });

  function closeEditor() {
    setDishToDelete(null);
    setEditingDish(null);
    setIsCreating(false);
  }

  async function openDish(dish) {
    setIsCreating(false);
    const full = await getStaffDish(dish.id);
    setEditingDish(full || dish);
  }

  function handleSaved() {
    closeEditor();
    router.refresh();
  }

  async function handleDelete(dishId) {
    const data = new FormData();
    data.set("id", dishId);
    const result = await deleteDishAction(data);
    if (result?.ok) {
      closeEditor();
      router.refresh();
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {dishes.length > 0 ? (
          <div className="w-full sm:max-w-md sm:flex-1">
            <SearchInput
              value={query}
              onChange={setQuery}
              label="Buscar plato"
              placeholder="Nombre o categoría"
            />
          </div>
        ) : null}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <ViewToggle value={viewMode} onChange={changeView} />
          <button
            type="button"
            onClick={() => {
              setEditingDish(null);
              setIsCreating(true);
            }}
            className="inline-flex min-h-11 w-fit items-center rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
          >
            Nuevo plato
          </button>
        </div>
      </div>

      {dishes.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-cream-light px-4 py-10 text-center text-sm text-stone-500">
          No hay platillos. Crea el primero.
        </p>
      ) : page.total === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-cream-light px-4 py-10 text-center text-sm text-stone-500">
          Nada coincide. Prueba otro nombre o limpia la búsqueda.
        </p>
      ) : viewMode === "grid" ? (
        <div>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {page.visible.map((dish) => (
            <button
              key={dish.id}
              type="button"
              onClick={() => openDish(dish)}
              className="overflow-hidden rounded-2xl border border-stone-200 bg-cream-light text-left transition hover:border-red-700"
            >
              <img src={dish.image} alt="" className="h-40 w-full object-cover" />
              <div className="p-4">
                <p className="truncate font-medium text-stone-800">{dish.name}</p>
                <p className="mt-1 text-sm text-stone-500">{dish.category}</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <p className="text-sm text-stone-800">{formatMoney(dish.price)}</p>
                  <p className={`text-xs font-medium ${dish.isAvailable ? "text-emerald-700" : "text-stone-500"}`}>
                    {dish.isAvailable ? "En carta" : "Oculto"}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
        <Pagination {...page.paginationProps} pageSizeOptions={GRID_SIZE_OPTIONS} />
        </div>
      ) : (
        <DataTable
          className="mt-6"
          caption="Platos de la carta"
          columns={dishColumns}
          paginator={page}
        />
      )}

      <Popup
        isOpen={Boolean(editingDish) || isCreating}
        onClose={closeEditor}
        title={isCreating ? "Nuevo plato" : editingDish?.name || ""}
        showClose
        closePosition="bar"
        headerTone="brand"
        maxWidthClass="max-w-[min(72rem,96vw)]"
        panelBgClass="bg-cream"
        overflowMode="none"
        panelClassName="px-4 pb-5 pt-4 sm:px-6 sm:pb-6 sm:pt-4 lg:px-8"
        listenEscape={!dishToDelete}
      >
        <DishForm
          key={editingDish?.id || "new"}
          action={isCreating ? createDishAction : updateDishAction}
          dish={isCreating ? null : editingDish}
          catalogs={catalogs}
          submitLabel={isCreating ? "Crear plato" : "Guardar cambios"}
          onSaved={handleSaved}
        />
      </Popup>

      <ConfirmPopup
        isOpen={Boolean(dishToDelete)}
        title="¿Estás seguro de eliminar el siguiente plato?"
        description="Esta acción no se puede deshacer. Desaparecerá de la carta."
        itemName={dishToDelete?.name}
        itemImage={dishToDelete?.image}
        confirmLabel="Eliminar plato"
        onCancel={() => setDishToDelete(null)}
        onConfirm={() => handleDelete(dishToDelete.id)}
      />
    </div>
  );
}
