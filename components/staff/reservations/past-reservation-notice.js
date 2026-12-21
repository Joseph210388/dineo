import { HiOutlineLockClosed } from "react-icons/hi";

/** Aviso de que la reserva ya es histórico y solo se puede consultar. */
export default function PastReservationNotice({ className = "", children = null }) {
  return (
    <div role="status" className={`flex items-start gap-3 rounded-2xl border border-stone-300 bg-cream-light px-4 py-3 text-sm text-stone-700 ${className}`}>
      <HiOutlineLockClosed className="mt-0.5 h-5 w-5 shrink-0 text-stone-600" aria-hidden />
      <div>
        <p className="font-semibold text-stone-900">Reserva pasada: solo lectura</p>
        <p className="mt-0.5">
          Las reservas de fechas pasadas son histórico y no se pueden modificar ni eliminar, para que los datos no se alteren.
        </p>
        {children}
      </div>
    </div>
  );
}
