"use client";

const noteClass =
  "mt-1.5 w-full resize-none rounded-xl border border-stone-300/80 bg-white px-3 py-2 text-sm text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-red-700 focus:ring-4 focus:ring-red-700/15";

export default function KitchenNoteField({ kitchenNote = "", onKitchenNoteChange }) {
  return (
    <div>
      <label htmlFor="kitchenNote" className="text-sm font-semibold text-stone-800">
        Nota para cocina <span className="font-normal text-stone-400">(opcional)</span>
      </label>
      <textarea
        id="kitchenNote"
        value={kitchenNote}
        onChange={(event) => onKitchenNoteChange?.(event.target.value)}
        rows={2}
        maxLength={280}
        placeholder="Ej. sin sal, diabético, poco picante…"
        className={noteClass}
      />
      <p className="mt-1 text-[0.65rem] text-stone-400">
        {(kitchenNote || "").length}/280
      </p>
    </div>
  );
}
