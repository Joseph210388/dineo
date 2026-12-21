"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Popup from "../popup/popup";
import { MapCanvas, tableChipClass } from "./reservations/restaurant-map";
import { HiOutlineUserGroup } from "react-icons/hi";
import { toast } from "../../lib/toast";
import { fileToCompressedJpegFile } from "../../lib/image-file";
import { uploadImage } from "../../backend/actions/storage";
import { getFloorPlanEditorData, saveFloorPlanAction } from "../../backend/actions/floor-plan";

const KEY_STEP = 1;
const KEY_STEP_BIG = 5;
const CENTER = { x: 50, y: 50 };

const buttonClass =
  "min-h-11 rounded-xl border border-stone-300 px-4 text-sm font-medium text-stone-700 transition hover:border-red-700 hover:text-red-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20 disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "min-h-11 rounded-xl bg-red-800 px-5 text-sm font-medium text-white transition hover:bg-red-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/30 disabled:cursor-not-allowed disabled:opacity-50";

const clampPercent = (value) => Math.round(Math.min(100, Math.max(0, value)) * 100) / 100;

function snapshotOf(planUrl, positions) {
  return JSON.stringify({ planUrl: planUrl || null, positions });
}

function Editor({ data, onClose }) {
  const router = useRouter();
  const canvasRef = useRef(null);
  const draggingId = useRef(null);
  const [planUrl, setPlanUrl] = useState(data.planUrl);
  const [positions, setPositions] = useState(() =>
    Object.fromEntries(data.tables.map((table) => [table.id, { x: table.x, y: table.y }]))
  );
  const [selectedId, setSelectedId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const initialSnapshot = useMemo(
    () => snapshotOf(data.planUrl, Object.fromEntries(data.tables.map((table) => [table.id, { x: table.x, y: table.y }]))),
    [data]
  );
  const hasChanges = snapshotOf(planUrl, positions) !== initialSnapshot;

  const placed = data.tables.filter((table) => positions[table.id]?.x != null);
  const unplaced = data.tables.filter((table) => positions[table.id]?.x == null);
  const selected = data.tables.find((table) => table.id === selectedId);

  function setPosition(id, next) {
    setPositions((current) => ({ ...current, [id]: next }));
  }

  function moveTo(event, id) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect?.width || !rect?.height) {
      return;
    }
    setPosition(id, {
      x: clampPercent(((event.clientX - rect.left) / rect.width) * 100),
      y: clampPercent(((event.clientY - rect.top) / rect.height) * 100),
    });
  }

  function handlePointerDown(event, id) {
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingId.current = id;
    setSelectedId(id);
  }

  function handlePointerMove(event, id) {
    if (draggingId.current === id) {
      moveTo(event, id);
    }
  }

  function handlePointerEnd() {
    draggingId.current = null;
  }

  // Las flechas mueven la mesa seleccionada: el arrastre no puede ser la única forma de colocarla
  function handleKeyDown(event, id) {
    const deltas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const delta = deltas[event.key];
    if (!delta) {
      return;
    }
    event.preventDefault();
    const step = event.shiftKey ? KEY_STEP_BIG : KEY_STEP;
    const current = positions[id];
    setPosition(id, {
      x: clampPercent(current.x + delta[0] * step),
      y: clampPercent(current.y + delta[1] * step),
    });
  }

  function placeTable(id) {
    setPosition(id, CENTER);
    setSelectedId(id);
  }

  function removeFromPlan(id) {
    setPosition(id, { x: null, y: null });
    setSelectedId(null);
  }

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    setUploading(true);
    setError("");
    try {
      // Los planos llevan líneas finas: algo más de resolución y calidad que una foto de plato
      const compressed = await fileToCompressedJpegFile(file, { maxSide: 1800, quality: 0.85, maxBytes: 700_000 });
      const body = new FormData();
      body.set("file", compressed);
      body.set("folder", "blog");
      const result = await uploadImage(body);
      if (!result.ok) {
        throw new Error(result.error);
      }
      setPlanUrl(result.url);
    } catch (uploadError) {
      setError(uploadError.message || "No se pudo subir la imagen");
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    const result = await saveFloorPlanAction({
      planUrl,
      positions: data.tables.map((table) => ({ id: table.id, x: positions[table.id].x, y: positions[table.id].y })),
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    toast.success("Plano guardado");
    router.refresh();
    onClose();
  }

  return (
    <div>
      <p className="text-sm text-stone-600">
        Sube el plano de tu local (opcional) y arrastra cada mesa a su sitio. También puedes seleccionarla y moverla con
        las flechas del teclado (Mayús para saltos grandes).
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className={`${buttonClass} inline-flex cursor-pointer items-center focus-within:ring-4 focus-within:ring-red-700/20`}>
          {uploading ? "Subiendo..." : planUrl ? "Cambiar imagen" : "Subir imagen del plano"}
          <input type="file" accept="image/*" onChange={handleFile} disabled={uploading} className="sr-only" />
        </label>
        {planUrl ? (
          <button type="button" onClick={() => setPlanUrl(null)} className={buttonClass}>
            Quitar imagen
          </button>
        ) : null}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_14rem]">
        <MapCanvas planUrl={planUrl} canvasRef={canvasRef}>
          <div className="absolute inset-0">
            {placed.map((table) => {
              const position = positions[table.id];
              const isSelected = table.id === selectedId;
              return (
                <button
                  key={table.id}
                  type="button"
                  onPointerDown={(event) => handlePointerDown(event, table.id)}
                  onPointerMove={(event) => handlePointerMove(event, table.id)}
                  onPointerUp={handlePointerEnd}
                  onPointerCancel={handlePointerEnd}
                  onKeyDown={(event) => handleKeyDown(event, table.id)}
                  onFocus={() => setSelectedId(table.id)}
                  aria-label={`Mesa ${table.number}, hasta ${table.capacity} personas. Posición ${Math.round(position.x)} por ciento horizontal, ${Math.round(position.y)} vertical. Arrastra o usa las flechas para moverla.`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none select-none outline-none active:cursor-grabbing focus-visible:ring-4 focus-visible:ring-red-700/40 ${tableChipClass(
                    isSelected ? "selected" : "neutral"
                  )}`}
                  style={{ left: `${position.x}%`, top: `${position.y}%` }}
                >
                  <span className="text-base font-bold tabular-nums sm:text-lg">{table.number}</span>
                  <span className="mt-0.5 inline-flex items-center gap-0.5 text-xs font-medium">
                    <HiOutlineUserGroup className="h-3 w-3" aria-hidden />
                    {table.capacity}
                  </span>
                </button>
              );
            })}
          </div>
        </MapCanvas>

        <aside aria-label="Mesas del local" className="space-y-4">
          <section>
            <h3 className="text-sm font-semibold text-stone-900">Sin colocar ({unplaced.length})</h3>
            {unplaced.length === 0 ? (
              <p className="mt-1 text-sm text-stone-600">Todas las mesas están en el plano.</p>
            ) : (
              <ul className="mt-2 flex flex-wrap gap-2">
                {unplaced.map((table) => (
                  <li key={table.id}>
                    <button type="button" onClick={() => placeTable(table.id)} className={`${buttonClass} !px-3`} title="Añadir al plano">
                      Mesa {table.number}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-live="polite">
            <h3 className="text-sm font-semibold text-stone-900">Mesa seleccionada</h3>
            {selected && positions[selected.id]?.x != null ? (
              <div className="mt-1">
                <p className="text-sm text-stone-700">
                  Mesa {selected.number} · hasta {selected.capacity} personas
                </p>
                <button type="button" onClick={() => removeFromPlan(selected.id)} className={`${buttonClass} mt-2`}>
                  Quitar del plano
                </button>
              </div>
            ) : (
              <p className="mt-1 text-sm text-stone-600">Pulsa una mesa del plano para seleccionarla.</p>
            )}
          </section>
        </aside>
      </div>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
        {!hasChanges ? <p className="mr-auto text-sm text-stone-600">Haz algún cambio para poder guardar.</p> : null}
        <button type="button" onClick={onClose} className={buttonClass}>
          Cancelar
        </button>
        <button type="button" onClick={handleSave} disabled={!hasChanges || saving || uploading} className={primaryButtonClass}>
          {saving ? "Guardando..." : "Guardar plano"}
        </button>
      </div>
    </div>
  );
}

/** Popup del plano del local: carga los datos al abrirse y monta el editor con ellos. */
export default function FloorPlanEditorPopup({ isOpen, onClose }) {
  const [state, setState] = useState({ status: "idle", data: null });

  useEffect(() => {
    if (!isOpen) {
      setState({ status: "idle", data: null });
      return undefined;
    }
    let cancelled = false;
    setState({ status: "loading", data: null });
    getFloorPlanEditorData()
      .then((data) => !cancelled && setState({ status: "ready", data }))
      .catch((reason) => {
        console.error("Plano del local:", reason);
        if (!cancelled) {
          setState({ status: "error", data: null });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  return (
    <Popup
      isOpen={isOpen}
      onClose={onClose}
      title="Plano del local"
      showClose
      closePosition="bar"
      headerTone="brand"
      maxWidthClass="max-w-5xl"
      panelBgClass="bg-cream"
      panelClassName="px-5 pb-6 pt-5 sm:px-7"
    >
      <div>
        {state.status === "loading" ? (
          <p className="py-10 text-center text-sm text-stone-600" role="status">
            Cargando plano…
          </p>
        ) : state.status === "error" ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800">
            No se pudo cargar el plano. Cierra e inténtalo de nuevo.
          </p>
        ) : state.status === "ready" ? (
          <Editor data={state.data} onClose={onClose} />
        ) : null}
      </div>
    </Popup>
  );
}
