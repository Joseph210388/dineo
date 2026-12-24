"use client";

import { useState } from "react";
import { HiOutlineShoppingCart } from "react-icons/hi";
import { addDishToCart } from "../../backend/actions/cart";
import { notifyCartChanged, notifyCartFly } from "../../lib/cart-events";
import { useAuth } from "../auth-provider";
import { useAuthModal } from "../auth-modal/auth-modal-provider";
import { isStaffRole } from "../../lib/roles";
import { toast } from "../../lib/toast";

export default function AddToCartButton({ dishId, imageUrl = "", dishName = "", variant = "card" }) {
  const { user, isLoaded } = useAuth();
  const { openAuth } = useAuthModal();
  const [isAdding, setIsAdding] = useState(false);
  const [message, setMessage] = useState("");

  // En las tarjetas de plato el aviso va fuera: dentro descuadraba el pie junto al precio
  function notify(type, text) {
    if (variant !== "list") {
      setMessage(text);
      return;
    }
    toast[type](dishName ? `${dishName}: ${text}` : text);
  }

  async function handleAddToCart(event) {
    event.stopPropagation();
    if (!isLoaded) {
      return;
    }

    // Sin cuenta no hay carrito: primero entrar o registrarse
    if (!user) {
      openAuth({ mode: "sign-in", reason: "cart" });
      return;
    }

    if (isStaffRole(user.role)) {
      notify("info", "El personal reserva en el panel, no desde la carta.");
      return;
    }

    setIsAdding(true);
    setMessage("");

    const from = event.currentTarget.getBoundingClientRect();

    try {
      await addDishToCart(user.id, null, dishId);
      if (imageUrl) {
        notifyCartFly({
          imageUrl,
          from: { x: from.left, y: from.top, w: from.width, h: from.height },
        });
      }
      notifyCartChanged();
      notify("success", "Añadido al carrito");
    } catch {
      notify("error", "No se pudo añadir. Inténtalo de nuevo.");
    } finally {
      setIsAdding(false);
    }
  }

  const isCompact = variant === "card" || variant === "list" || variant === "mini";
  const label = !isLoaded
    ? "..."
    : isAdding
    ? "..."
    : variant === "mini"
      ? "Añadir"
      : variant === "list" || variant === "card"
        ? "Añadir"
        : "Añadir al carrito";
  const buttonClass =
    variant === "popup"
      ? "w-full rounded-2xl bg-red-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-800 disabled:opacity-60 sm:w-auto"
      : variant === "mini"
        ? "inline-flex w-full items-center justify-center gap-1 rounded-lg bg-red-800 px-1.5 py-1.5 text-[0.65rem] font-medium text-white transition hover:bg-red-900 disabled:opacity-60"
      : variant === "list"
        ? "ml-auto inline-flex shrink-0 min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl bg-red-800 px-3 text-xs font-medium text-white transition hover:bg-red-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2 disabled:opacity-60 sm:px-4"
        : "inline-flex w-full items-center justify-center gap-1 rounded-xl bg-red-800 px-2 py-1.5 text-[0.7rem] font-medium text-white transition hover:bg-red-900 disabled:opacity-60 sm:gap-1.5 sm:px-2.5 sm:py-2 sm:text-xs";

  return (
    <div className={variant === "popup" ? "min-w-0 flex-1" : variant === "list" ? "ml-auto shrink-0" : "w-full"}>
      <button
        type="button"
        onClick={handleAddToCart}
        aria-label={variant === "list" && dishName ? `Añadir ${dishName} al carrito` : undefined}
        aria-busy={isAdding}
        disabled={!isLoaded || isAdding}
        className={buttonClass}
      >
        {isCompact && isLoaded && !isAdding ? (
          <HiOutlineShoppingCart
            className={
              variant === "mini"
                ? "h-3 w-3 shrink-0"
                : "h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4"
            }
            aria-hidden="true"
          />
        ) : null}
        {/* En tarjetas estrechas queda solo el icono; el texto sigue para lectores de pantalla */}
        {variant === "list" ? <span className="sr-only sm:not-sr-only">{label}</span> : label}
      </button>
      {message && variant !== "mini" ? (
        <p role="status" className={`mt-2 text-xs ${variant === "popup" ? "text-stone-400" : "text-stone-600"}`}>{message}</p>
      ) : null}
    </div>
  );
}
