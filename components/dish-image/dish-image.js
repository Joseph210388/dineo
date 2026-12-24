"use client";

import { useState } from "react";
import { MdOutlineRestaurant } from "react-icons/md";

// Las fotos enlazadas a otras webs pueden dejar de cargar: se muestra un icono en vez de la imagen rota
export default function DishImage({ src, alt = "", className = "" }) {
  const [failedSrc, setFailedSrc] = useState("");

  if (!src || failedSrc === src) {
    return (
      <span role={alt ? "img" : undefined} aria-label={alt || undefined} className={`flex items-center justify-center bg-stone-100 text-stone-400 ${className}`}>
        <MdOutlineRestaurant className="h-8 w-8" aria-hidden />
      </span>
    );
  }

  return (
    <img
      // Si la foto falló antes de que React escuchara el error, se detecta al montar
      ref={(image) => {
        if (image?.complete && image.naturalWidth === 0) setFailedSrc(src);
      }}
      src={src}
      alt={alt}
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}
