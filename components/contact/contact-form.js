"use client";

import { useState } from "react";
import { sendContactMessageAction } from "../../backend/actions/contact";

const fieldClass =
  "mt-1.5 w-full rounded-md border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none transition focus:border-red-700 focus:ring-4 focus:ring-red-700/15";

const EMPTY_FORM = { name: "", email: "", message: "" };

/** Formulario público de Contacto: el mensaje llega a la sección «Mensajes» del panel. */
export default function ContactForm() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  function updateField(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus("sending");
    setError("");

    const result = await sendContactMessageAction({ ...form, website: honeypot });

    if (result.ok) {
      setForm(EMPTY_FORM);
      setStatus("sent");
    } else {
      setError(result.error || "No hemos podido enviar tu mensaje.");
      setStatus("idle");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-6 text-emerald-900">
        <p className="text-lg font-semibold">¡Mensaje enviado!</p>
        <p className="mt-1 text-sm">Gracias por escribirnos. Te responderemos al correo que nos has dado.</p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-4 min-h-11 rounded-md border border-emerald-300 px-4 text-sm font-medium transition hover:bg-emerald-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/30"
        >
          Enviar otro mensaje
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="contact-name" className="text-sm font-medium text-stone-700">
          Nombre
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          required
          maxLength={100}
          autoComplete="name"
          value={form.name}
          onChange={updateField("name")}
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor="contact-email" className="text-sm font-medium text-stone-700">
          Correo
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          value={form.email}
          onChange={updateField("email")}
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor="contact-message" className="text-sm font-medium text-stone-700">
          Mensaje
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          maxLength={2000}
          value={form.message}
          onChange={updateField("message")}
          className={`${fieldClass} resize-y`}
        />
        <p className="mt-1 text-right text-xs text-stone-600">{form.message.length}/2000</p>
      </div>

      {/* Trampa para bots: las personas no lo ven ni lo rellenan */}
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label htmlFor="contact-website">No rellenar</label>
        <input
          id="contact-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(event) => setHoneypot(event.target.value)}
        />
      </div>

      {error ? (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={status === "sending"}
        className="min-h-11 w-full rounded-md bg-red-700 px-6 text-sm font-medium uppercase tracking-wide text-white transition hover:bg-red-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/30 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "sending" ? "Enviando…" : "Enviar"}
      </button>
    </form>
  );
}
