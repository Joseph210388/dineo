"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import MultiSelectField from "./multi-select-field";
import DishImageEditor from "./dish-image-editor";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-stone-300/80 bg-cream px-3.5 py-2.5 text-sm text-stone-800 outline-none ring-red-700/15 transition placeholder:text-stone-500 focus:border-red-700 focus:bg-white focus:ring-4";

function Field({ label, className = "", children }) {
  return (
    <label className={`block text-sm font-medium text-stone-700 ${className}`.trim()}>
      {label}
      {children}
    </label>
  );
}

// Foto fiel del formulario: sirve para saber si algo cambió. Los ids múltiples se ordenan
// porque marcar A→B o B→A no es un cambio real.
function getFormSnapshot(form) {
  const entries = [...new FormData(form).entries()].map(([key, value]) => [key, String(value)]);
  const multi = new Set(["ingredientIds", "allergenIds"]);
  const single = entries.filter(([key]) => !multi.has(key));
  const grouped = [...multi].map((key) =>
    `${key}=${entries.filter(([name]) => name === key).map(([, value]) => value).sort().join(",")}`
  );
  return JSON.stringify([single, grouped]);
}

export default function DishForm({ action, dish, catalogs, submitLabel, onSaved }) {
  const formRef = useRef(null);
  const initialSnapshot = useRef("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [canSave, setCanSave] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Arrays estables: si se crearan en cada render, los hijos reiniciarían su estado
  const extraImages = useMemo(() => dish?.extraImages || [], [dish]);
  const ingredientIds = useMemo(() => dish?.ingredientIds || [], [dish]);
  const allergenIds = useMemo(() => dish?.allergenIds || [], [dish]);

  // Guardar solo aparece cuando hay cambios y se habilita si el formulario es válido
  const refreshCanSave = useCallback(() => {
    const form = formRef.current;
    if (!form) {
      return;
    }
    const isComplete = form.checkValidity() && Boolean(new FormData(form).get("imageUrl"));
    const changed = getFormSnapshot(form) !== initialSnapshot.current;
    setHasChanges(changed);
    setCanSave(isComplete && changed);
  }, []);

  useEffect(() => {
    initialSnapshot.current = getFormSnapshot(formRef.current);
    refreshCanSave();
  }, [refreshCanSave]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const form = event.currentTarget;
    const data = new FormData(form);
    if (!String(data.get("imageUrl") || "").trim()) {
      setError("Añade al menos una foto (subir o URL)");
      return;
    }

    setIsSubmitting(true);
    const result = await action(data);
    setIsSubmitting(false);

    if (!result?.ok) {
      setError(result?.message || "No se pudo guardar");
      return;
    }

    onSaved?.(result);
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onInput={refreshCanSave}
      onChange={refreshCanSave}
      className="flex min-h-0 flex-1 flex-col"
    >
      {dish ? <input type="hidden" name="id" value={dish.id} /> : null}

      <div className="thin-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-1 pb-2">
        {/* Fotos arriba / a la izquierda y más compactas */}
        <div className="grid gap-4 lg:grid-cols-[minmax(11rem,16rem)_minmax(0,1fr)] lg:items-start">
          <aside className="flex flex-col gap-2.5 rounded-2xl border border-stone-300/70 bg-stone-200/40 p-2.5 sm:p-3">
            <p className="text-sm font-medium text-stone-700">Fotos</p>
            <DishImageEditor
              key={dish?.id || "new"}
              mainImage={dish?.image || ""}
              extraImages={extraImages}
              onChange={refreshCanSave}
              compact
            />
          </aside>

          <div className="grid gap-3 rounded-2xl border border-stone-200/90 bg-cream p-3 sm:grid-cols-2 sm:p-4">
            <Field label="Nombre" className="sm:col-span-2">
              <input className={inputClass} name="name" defaultValue={dish?.name || ""} required />
            </Field>

            <Field label="Categoría">
              {(catalogs?.categories || []).length ? (
                <select
                  className={inputClass}
                  name="category"
                  defaultValue={dish?.category || ""}
                  required
                >
                  <option value="" disabled>
                    Elige una categoría
                  </option>
                  {(catalogs?.categories || []).map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="mt-1.5 rounded-xl border border-dashed border-stone-300 bg-cream px-3 py-3 text-sm text-stone-500">
                  Primero crea categorías en{" "}
                  <a
                    href="/staff/settings?catalog=categories"
                    className="font-medium text-red-800 underline-offset-2 hover:underline"
                  >
                    su tabla
                  </a>
                  .
                </p>
              )}
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Precio (€)">
                <input
                  className={inputClass}
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={dish?.price ?? ""}
                  required
                />
              </Field>
              <Field label="Stock">
                <input
                  className={inputClass}
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue={dish?.stock ?? 0}
                />
              </Field>
            </div>

            <Field label="Descripción" className="sm:col-span-2">
              <textarea
                className={`${inputClass} h-48 max-h-48 resize-none overflow-y-auto`}
                name="description"
                defaultValue={dish?.description || ""}
                maxLength={280}
                required
              />
            </Field>

            <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
              <MultiSelectField
                name="ingredientIds"
                label="Ingredientes"
                options={catalogs?.ingredients || []}
                selectedIds={ingredientIds}
                onChange={refreshCanSave}
                catalogHref="/staff/settings?catalog=ingredients"
                emptyText="Aún no hay ingredientes. Créalos en la tabla de ingredientes."
                placeholder="Seleccionar ingredientes…"
              />
              <MultiSelectField
                name="allergenIds"
                label="Alérgenos"
                options={catalogs?.allergens || []}
                selectedIds={allergenIds}
                onChange={refreshCanSave}
                catalogHref="/staff/settings?catalog=allergens"
                emptyText="Aún no hay alérgenos. Créalos en la tabla de alérgenos."
                placeholder="Seleccionar alérgenos…"
              />
            </div>
          </div>
        </div>

        {error ? <p className="text-sm text-red-700">{error}</p> : null}
      </div>

      {hasChanges || isSubmitting ? (
        <div className="mt-1 flex shrink-0 items-center justify-end gap-3 border-t border-stone-300/70 pt-4">
          {!canSave && !isSubmitting ? (
            <p className="text-xs text-stone-600">
              {dish ? "Completa los campos obligatorios para guardar" : "Completa el formulario para poder crear"}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={isSubmitting || !canSave}
            className="rounded-xl bg-red-800 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Guardando..." : submitLabel}
          </button>
        </div>
      ) : null}
    </form>
  );
}
