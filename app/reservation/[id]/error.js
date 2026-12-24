"use client";

import Link from "next/link";

export default function ReservationError({ reset }) {
  return (
    <div role="alert" className="bg-cream px-[4%] py-16 text-center">
      <h1 className="text-2xl font-semibold text-stone-900">No hemos podido abrir la reserva</h1>
      <p className="mt-2 text-stone-600">Tu reserva sigue guardada. Inténtalo de nuevo.</p>
      <button type="button" onClick={reset} className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-red-800 px-5 text-sm font-semibold text-white hover:bg-red-900">
        Reintentar
      </button>
      <p className="mt-3">
        <Link href="/reservation" className="inline-flex min-h-11 items-center text-sm font-semibold text-red-800 underline">
          Volver a Reservas
        </Link>
      </p>
    </div>
  );
}
