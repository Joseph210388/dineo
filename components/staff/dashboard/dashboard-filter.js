"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import DateRangePicker from "../../date-range-picker/date-range-picker";
import { getDashboardPresets } from "../../../lib/date-range";

/** El rango vive en la URL: se puede recargar o compartir sin perderlo. */
export default function DashboardFilter({ range }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleChange({ from, to }) {
    // "Borrar" deja las fechas vacías y vuelve al rango por defecto
    const url = from && to ? `/staff?from=${from}&to=${to}` : "/staff";
    startTransition(() => router.replace(url, { scroll: false }));
  }

  return (
    <div className="w-full sm:w-72">
      <DateRangePicker label="Periodo" value={range} onChange={handleChange} getPresets={getDashboardPresets} />
      <p role="status" className="sr-only">{isPending ? "Actualizando resumen" : ""}</p>
    </div>
  );
}
