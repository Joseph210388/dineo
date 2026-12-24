import Link from "next/link";

export default function ReservationNotFound() {
  return (
    <div className="bg-cream px-[4%] py-16 text-center">
      <h1 className="text-2xl font-semibold text-stone-900">No encontramos esa reserva</h1>
      <Link href="/reservation" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-red-800 px-5 text-sm font-semibold text-white hover:bg-red-900">
        Volver a Reservas
      </Link>
    </div>
  );
}
