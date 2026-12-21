import { getStaffReservationsPageData } from "../../../backend/actions/staff";
import { getFloorPlanForDate } from "../../../backend/actions/floor-plan";
import StaffReservationsBoard from "../../../components/staff/staff-reservations-board";
import StaffReservationsDayBoard from "../../../components/staff/staff-reservations-day-board";

export default async function StaffReservationsPage({ searchParams }) {
  const params = await searchParams;
  const requested = typeof params?.date === "string" ? params.date : "";
  const data = await getStaffReservationsPageData(requested);

  // Cada día se ve con el plano que tenía el local ese día (si hay historial); las mesas se cruzan por id
  const floorPlan = await getFloorPlanForDate(data.date);
  const tables = floorPlan.fromHistory
    ? data.tables.map((table) => {
        const layout = floorPlan.tables.find((item) => item.id === table.id);
        return { ...table, x: layout?.x ?? null, y: layout?.y ?? null };
      })
    : data.tables;

  return (
    <main className="w-full">
      <StaffReservationsDayBoard
        date={data.date}
        isPastDay={data.isPastDay}
        stats={data.stats}
        tables={tables}
        planUrl={floorPlan.planUrl}
        reservations={data.reservations}
        history={<StaffReservationsBoard />}
      />
    </main>
  );
}
