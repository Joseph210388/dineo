import { redirect } from "next/navigation";
import { listContactMessages } from "../../../backend/actions/contact";
import StaffMessagesBoard from "../../../components/staff/staff-messages-board";

export default async function StaffMessagesPage() {
  let messages;

  try {
    messages = await listContactMessages();
  } catch (error) {
    console.error("No se pudieron cargar los mensajes:", error.message);
    redirect("/staff");
  }

  return (
    <main className="mx-auto w-full max-w-6xl">
      {messages.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-stone-300 bg-cream-light px-4 py-10 text-center text-sm text-stone-600">
          Todavía no ha llegado ningún mensaje desde el formulario de Contacto.
        </p>
      ) : (
        <StaffMessagesBoard messages={messages} />
      )}
    </main>
  );
}
