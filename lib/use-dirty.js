import { useState } from "react";

/** Indica si los valores de un formulario difieren de los últimos guardados. */
export function useDirty(values) {
  const current = JSON.stringify(values);
  const [saved, setSaved] = useState(current);
  return {
    isDirty: current !== saved,
    // Se llama al cargar otro registro o al guardar, con las claves en el mismo orden
    markSaved: (next = values) => setSaved(JSON.stringify(next)),
  };
}
