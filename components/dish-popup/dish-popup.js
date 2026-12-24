"use client";

import { useEffect, useState } from "react";
import AddToCartButton from "../addToCartButton/addtocartbutton";
import DishImage from "../dish-image/dish-image";
import FavoriteButton from "../favorite-button/favorite-button";
import Popup from "../popup/popup";
import { formatMoney } from "../../backend/staff-format";

export default function DishPopup({ dish, onClose, onOpenDish, showClose = true }) {
  const photos = dish.images?.length ? dish.images : [dish.image];
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    setPhotoIndex(0);
  }, [dish.id]);

  const currentPhoto = photos[photoIndex] || dish.image;

  return (
    <Popup
      onClose={onClose}
      title=""
      showClose={showClose}
      closePosition="overlay"
      headerTone="light"
      maxWidthClass="max-w-xl sm:max-w-2xl"
      zClass="z-50"
    >
      <article>
        <div className="relative">
          <DishImage
            src={currentPhoto}
            alt={dish.name}
            className="h-[36vh] min-h-52 w-full object-cover sm:h-72"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white via-white/40 to-transparent" />

          {photos.length > 1 ? (
            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
              {photos.map((photo, index) => (
                <button
                  key={photo}
                  type="button"
                  onClick={() => setPhotoIndex(index)}
                  className={`h-2 w-2 rounded-full ${index === photoIndex ? "bg-red-700" : "bg-stone-400"}`}
                  aria-label={`Foto ${index + 1}`}
                />
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-5 px-5 pb-6 pt-2 sm:px-7 sm:pb-7">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-red-700">{dish.category}</p>

          <div className="flex items-start justify-between gap-3">
            <h2 className="min-w-0 text-[clamp(1.5rem,5vw,2.1rem)] leading-tight">{dish.name}</h2>
            <FavoriteButton dish={dish} variant="panel" />
          </div>

          <p className="text-sm leading-relaxed text-stone-600 sm:text-base">{dish.description}</p>

          <div>
            <h3 className="text-sm font-semibold text-stone-900">Alérgenos</h3>
            {dish.allergens?.length ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {dish.allergens.map((allergen) => (
                  <span key={allergen} className="rounded-full bg-red-50 px-3 py-1 text-xs text-red-800">
                    {allergen}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-sm text-stone-500">Aún no hay alérgenos indicados para este plato.</p>
            )}
          </div>

          {dish.ingredients?.length ? (
            <p className="text-sm text-stone-600">
              <span className="font-semibold text-stone-800">Ingredientes: </span>
              {dish.ingredients.join(", ")}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 border-t border-stone-100 pt-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm text-stone-500">Total del plato:</p>
              <p className="text-[clamp(1.5rem,4vw,2rem)] text-stone-900">{formatMoney(dish.price)}</p>
            </div>
            <AddToCartButton dishId={dish._id} imageUrl={dish.image} variant="popup" />
          </div>

          {dish.suggestions?.length ? (
            <div>
              <h3 className="text-sm font-semibold text-stone-900">También te puede gustar</h3>
              <p className="mt-1 text-xs text-stone-500">
                Sugerencias según la categoría del plato.
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {dish.suggestions.map((suggestion) => (
                  <button
                    key={suggestion.id}
                    type="button"
                    onClick={() => onOpenDish(suggestion.id)}
                    className="flex items-center gap-3 rounded-2xl border border-stone-200 p-2 text-left hover:border-red-700 sm:flex-col sm:items-stretch"
                  >
                    <DishImage
                      src={suggestion.image}
                      className="h-12 w-12 rounded-lg object-cover sm:h-20 sm:w-full"
                    />
                    <span className="text-sm text-stone-800">{suggestion.name}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </article>
    </Popup>
  );
}
