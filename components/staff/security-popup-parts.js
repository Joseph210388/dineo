"use client";

import { useEffect, useRef, useState } from "react";
import Popup from "../popup/popup";

// Estilos compartidos por los popups de contraseña y de correo
export const inputClass =
  "mt-1.5 w-full rounded-xl border border-stone-300/80 bg-cream px-3.5 py-2.5 text-sm text-stone-800 outline-none ring-red-700/15 transition placeholder:text-stone-500 focus:border-red-700 focus:bg-white focus:ring-4";
export const primaryButtonClass =
  "min-h-11 rounded-xl bg-red-800 px-5 text-sm font-medium text-white transition hover:bg-red-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/30 disabled:cursor-not-allowed disabled:opacity-50";
export const secondaryButtonClass =
  "min-h-11 rounded-xl border border-stone-300 px-4 text-sm font-medium text-stone-700 transition hover:border-red-700 hover:text-red-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20";

export function Field({ label, htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-medium text-stone-700">
      {label}
      {children}
    </label>
  );
}

export function FormMessage({ error }) {
  return error ? (
    <p role="alert" className="text-sm text-red-700">
      {error}
    </p>
  ) : null;
}

/**
 * Popup de seguridad. Al cerrar desmonta el contenido (tras la animación de salida)
 * para que nunca queden contraseñas, códigos ni pasos a medias escritos.
 */
export default function SecurityPopup({ isOpen, onClose, title, description, children }) {
  const [mounted, setMounted] = useState(isOpen);
  const closeTimer = useRef(null);

  useEffect(() => {
    if (isOpen) {
      clearTimeout(closeTimer.current);
      setMounted(true);
    } else {
      closeTimer.current = setTimeout(() => setMounted(false), 250);
    }
    return () => clearTimeout(closeTimer.current);
  }, [isOpen]);

  return (
    <Popup
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      showClose
      closePosition="bar"
      headerTone="brand"
      maxWidthClass="max-w-md"
      panelBgClass="bg-cream"
      panelClassName="px-5 pb-6 pt-5 sm:px-7"
    >
      {mounted ? (
        <div>
          <p className="mb-4 text-sm text-stone-600">{description}</p>
          {children}
        </div>
      ) : null}
    </Popup>
  );
}
