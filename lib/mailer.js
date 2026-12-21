// Solo servidor: envío de correos con Resend (https://resend.com) mediante su API REST.
// Sin dependencias extra. Variables: RESEND_API_KEY y RESEND_FROM (p. ej. "Taipei <no-reply@tudominio.com>").

export class MailNotConfiguredError extends Error {
  constructor() {
    super("El envío de correos no está configurado todavía (falta RESEND_API_KEY).");
    this.name = "MailNotConfiguredError";
  }
}

export async function sendEmail({ to, subject, text }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new MailNotConfiguredError();
  }

  // onboarding@resend.dev es el remitente de pruebas de Resend (solo entrega al dueño de la cuenta)
  const from = process.env.RESEND_FROM || "Taipei <onboarding@resend.dev>";

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, text }),
  });

  if (!response.ok) {
    // No reenviamos el detalle del proveedor al usuario: puede incluir datos internos
    console.error("Resend rechazó el correo:", response.status, await response.text());
    throw new Error("No se pudo enviar el correo. Inténtalo de nuevo en unos minutos.");
  }
}
