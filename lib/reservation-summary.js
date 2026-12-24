import { getTodayIso } from "./date-range";

/** Número de reserva tal como se le enseña al cliente (#0007). */
export function reservationCode(id) {
  return `#${String(id).padStart(4, "0")}`;
}

/** Próxima = desde hoy (hora del local) y ni cancelada ni completada. */
export function isUpcomingReservation(reservation) {
  return reservation.reservationDate >= getTodayIso() && !["cancelled", "completed"].includes(reservation.status);
}
