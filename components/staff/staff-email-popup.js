"use client";

import { useState } from "react";
import PasswordInput from "../password-input/password-input";
import { toast } from "../../lib/toast";
import {
  confirmNewEmailCodeAction,
  requestEmailChangeAction,
  verifyCurrentEmailCodeAction,
} from "../../backend/actions/security";
import SecurityPopup, {
  Field,
  FormMessage,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "./security-popup-parts";

// Pasos: start (correo nuevo + contraseña) → current (código del correo actual) → new (código del correo nuevo)
function EmailForm({ onDone }) {
  const [step, setStep] = useState("start");
  const [token, setToken] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function restart() {
    setStep("start");
    setToken("");
    setError("");
  }

  async function runStep(action, payload, onSuccess) {
    setBusy(true);
    setError("");
    const result = await action(payload);
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    onSuccess(result);
  }

  function handleStart(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    runStep(
      requestEmailChangeAction,
      { newEmail: data.get("newEmail"), currentPassword: data.get("currentPassword") },
      (result) => {
        setToken(result.token);
        setSentTo(result.sentTo);
        setStep("current");
      }
    );
  }

  function handleCode(event) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("code");
    const isCurrentStep = step === "current";
    runStep(
      isCurrentStep ? verifyCurrentEmailCodeAction : confirmNewEmailCodeAction,
      { token, code },
      (result) => {
        if (isCurrentStep) {
          setToken(result.token);
          setSentTo(result.sentTo);
          setStep("new");
          return;
        }
        toast.success("Correo actualizado");
        onDone();
      }
    );
  }

  if (step === "start") {
    return (
      <form onSubmit={handleStart} className="space-y-3">
        <Field label="Correo nuevo" htmlFor="new-email">
          <input id="new-email" name="newEmail" type="email" required autoComplete="off" className={inputClass} />
        </Field>
        <Field label="Tu contraseña" htmlFor="email-password">
          {/* "new-password" evita que Chrome rellene aquí el usuario y la clave guardados: este no es un inicio de sesión */}
          <PasswordInput id="email-password" name="currentPassword" required autoComplete="new-password" className={inputClass} />
        </Field>
        <FormMessage error={error} />
        <div className="flex justify-end">
          <button type="submit" disabled={busy} className={primaryButtonClass}>
            {busy ? "Enviando..." : "Enviar código al correo actual"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form key={step} onSubmit={handleCode} className="space-y-3">
      <p className="text-sm text-stone-700" aria-live="polite">
        <span className="font-semibold">Paso {step === "current" ? "1" : "2"} de 2.</span> Te enviamos un código a{" "}
        <span className="font-medium">{sentTo}</span>
        {step === "current" ? " (tu correo actual)." : " (tu correo nuevo)."}
      </p>
      <Field label="Código de 6 dígitos" htmlFor="email-code">
        <input
          id="email-code"
          name="code"
          required
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          className={`${inputClass} tracking-[0.3em] tabular-nums`}
        />
      </Field>
      <FormMessage error={error} />
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={restart} className={secondaryButtonClass}>
          Empezar de nuevo
        </button>
        <button type="submit" disabled={busy} className={primaryButtonClass}>
          {busy ? "Comprobando..." : step === "current" ? "Verificar y continuar" : "Confirmar cambio"}
        </button>
      </div>
    </form>
  );
}

/** Popup para cambiar el correo del personal con doble verificación. */
export default function StaffEmailPopup({ isOpen, onClose }) {
  return (
    <SecurityPopup
      isOpen={isOpen}
      onClose={onClose}
      title="Cambiar correo"
      description="Confirmamos el cambio con un código en tu correo actual y otro en el nuevo."
    >
      <EmailForm onDone={onClose} />
    </SecurityPopup>
  );
}
