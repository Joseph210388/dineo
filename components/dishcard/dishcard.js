"use client";

import { formatAmount } from "../../backend/staff-format";
import AddToCartButton from "../addToCartButton/addtocartbutton";
import DishImage from "../dish-image/dish-image";
import FavoriteButton from "../favorite-button/favorite-button";

// Dos en móvil, tres en tablet; en lg vuelve a dos porque entra el panel de filtros
export const DISH_CARD_GRID_CLASS =
  "grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3";

const CARD_CLASS =
  "group flex min-w-0 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition duration-200 hover:border-red-900/25 hover:shadow-lg motion-safe:hover:-translate-y-0.5";

// La foto abre lo mismo que el nombre: se saca del tabulador para no repetir la parada
function CardImage({ dish, onOpen, className }) {
  return (
    <button type="button" tabIndex={-1} aria-hidden onClick={() => onOpen(dish)} className={`block overflow-hidden bg-stone-100 ${className}`}>
      <DishImage src={dish.image} className="h-full w-full object-cover transition duration-300 motion-safe:group-hover:scale-105" />
    </button>
  );
}

function CardText({ dish, onOpen }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-xs font-semibold uppercase tracking-[0.14em] text-red-800">{dish.category}</p>
      <h3 className="mt-1 line-clamp-3 break-words text-[clamp(0.95rem,2.4vw,1.15rem)] font-semibold leading-snug text-stone-900 sm:line-clamp-2">
        <button type="button" onClick={() => onOpen(dish)} className="rounded text-left hover:text-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-700">
          {dish.name}
        </button>
      </h3>
      {/* Tope de 3 líneas con «…»; el texto completo se lee al abrir el plato */}
      {dish.description ? <p className="mt-1.5 line-clamp-3 max-w-prose break-words text-xs leading-relaxed text-stone-600 sm:text-sm">{dish.description}</p> : null}
    </div>
  );
}

function CardFooter({ dish }) {
  return (
    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
      <p className="whitespace-nowrap text-[clamp(1.15rem,3vw,1.45rem)] font-semibold tabular-nums leading-none text-stone-900">
        {formatAmount(dish.price)}
        <span className="ml-0.5 text-[0.65em] text-stone-600">€</span>
      </p>
      <AddToCartButton dishId={dish._id} imageUrl={dish.image} dishName={dish.name} variant="list" />
    </div>
  );
}

function GridDishCard({ dish, onOpen }) {
  return (
    <article className={`${CARD_CLASS} h-full flex-col`}>
      <div className="relative">
        <CardImage dish={dish} onOpen={onOpen} className="aspect-[4/3] w-full" />
        <div className="absolute right-2 top-2">
          <FavoriteButton dish={dish} variant="overlay" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-3 sm:p-4">
        <CardText dish={dish} onOpen={onOpen} />
        <CardFooter dish={dish} />
      </div>
    </article>
  );
}

function ListDishCard({ dish, onOpen }) {
  return (
    <article className={CARD_CLASS}>
      <CardImage dish={dish} onOpen={onOpen} className="relative w-24 shrink-0 self-stretch sm:w-44 [&>img]:absolute [&>img]:inset-0" />

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-3 sm:p-4">
        <div className="flex items-start justify-between gap-3">
          <CardText dish={dish} onOpen={onOpen} />
          <FavoriteButton dish={dish} variant="inline" />
        </div>
        <CardFooter dish={dish} />
      </div>
    </article>
  );
}

export default function DishCard({ dish, onOpen, variant = "grid" }) {
  if (variant === "list") {
    return <ListDishCard dish={dish} onOpen={onOpen} />;
  }

  return <GridDishCard dish={dish} onOpen={onOpen} />;
}
