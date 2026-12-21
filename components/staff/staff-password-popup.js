"use client";

import { useState } from "react";
import PasswordInput from "../password-input/password-input";
import { toast } from "../../lib/toast";
import { changeStaffPasswordAction } from "../../backend/actions/security";
import SecurityPopup, { Field, FormMessage, inputClass, primaryButtonClass } from "./security-popup-parts";

function PasswordForm({ onDone }) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");

    if (data.get("newPassword") !== data.get("confirmPassword")) {
      setError("La nueva contraseña y su confirmación no coinciden");
      return;
    }

    setSaving(true);
    const result = await changeStaffPasswordAction({
      currentPassword: data.get("currentPassword"),
      newPassword: data.get("newPassword"),
    });
    setSaving(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    toast.success("Contraseña actualizada. Se cerraron tus otras sesiones.");
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Field label="Contraseña actual" htmlFor="current-password">
        <PasswordInput id="current-password" name="currentPassword" required className={inputClass} />
      </Field>
      <Field label="Nueva contraseña" htmlFor="new-password">
        <PasswordInput id="new-password" name="newPassword" required minLength={8} autoComplete="new-password" className={inputClass} />
      </Field>
      <Field label="Repite la nueva contraseña" htmlFor="confirm-password">
        <PasswordInput id="confirm-password" name="confirmPassword" required minLength={8} autoComplete="new-password" className={inputClass} />
      </Field>
      <FormMessage error={error} />
      <div className="flex justify-end">
        <button type="submit" disabled={saving} className={primaryButtonClass}>
          {saving ? "Guardando..." : "Cambiar contraseña"}
        </button>
      </div>
    </form>
  );
}

/** Popup para cambiar la contraseña del personal. */
export default function StaffPasswordPopup({ isOpen, onClose }) {
  return (
    <SecurityPopup
      isOpen={isOpen}
      onClose={onClose}
      title="Cambiar contraseña"
      description="Mínimo 8 caracteres. Al cambiarla se cierran las demás sesiones abiertas."
    >
      <PasswordForm onDone={onClose} />
    </SecurityPopup>
  );
}
