"use client";

import { useEffect, useId, useRef, useState } from "react";
import { HiOutlineChevronDown } from "react-icons/hi";
import OptionCheck from "./option-check";

/**
 * Desplegable compacto con varias opciones marcables (para barras de filtros).
 * options: [{ id, label }] · value: lista de ids marcados · onChange(nuevaLista)
 */
export default function MultiSelectDropdown({
  label,
  options,
  value,
  onChange,
  emptyLabel = "Todos",
  className = "",
  labelClassName = "mb-1 text-xs font-medium text-stone-600",
  buttonClassName = "bg-cream-light py-3",
}) {
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  const listId = useId();
  const labelId = useId();
  const summaryId = useId();

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    function onPointerDown(event) {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const selected = options.filter((option) => value.includes(option.id));
  const summary =
    selected.length === 0 ? emptyLabel : selected.length === 1 ? selected[0].label : `${selected.length} seleccionados`;

  function toggle(id) {
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <span id={labelId} className={`block ${labelClassName}`}>{label}</span>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={`${labelId} ${summaryId}`}
        className={`flex w-full items-center justify-between gap-3 rounded-xl border border-stone-300 px-3.5 text-sm text-stone-800 outline-none transition hover:border-red-700 focus-visible:border-red-700 focus-visible:ring-4 focus-visible:ring-red-700/15 ${buttonClassName}`}
      >
        <span id={summaryId} className={`truncate ${selected.length ? "font-medium" : "text-stone-600"}`}>{summary}</span>
        <HiOutlineChevronDown className={`h-4 w-4 shrink-0 text-stone-500 transition ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {open ? (
        <div className="absolute left-0 top-full z-30 mt-2 w-full min-w-[13rem] overflow-hidden rounded-xl border border-stone-300 bg-cream shadow-lg shadow-stone-900/15">
          <ul id={listId} role="listbox" aria-multiselectable="true" aria-label={label} className="py-1">
            {options.map((option) => {
              const active = value.includes(option.id);
              return (
                <li key={option.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => toggle(option.id)}
                    className={`flex min-h-11 w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm hover:bg-cream-light focus:outline-none focus-visible:bg-cream-light sm:min-h-10 ${
                      active ? "bg-red-50 text-red-900" : "text-stone-700"
                    }`}
                  >
                    <OptionCheck active={active} />
                    <span className="truncate">{option.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {selected.length ? (
            <button
              type="button"
              onClick={() => onChange([])}
              className="w-full border-t border-stone-200 px-3.5 py-2.5 text-left text-xs font-semibold text-red-800 hover:bg-cream-light"
            >
              Quitar selección
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
