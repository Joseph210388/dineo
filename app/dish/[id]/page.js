import Link from "next/link";
import { notFound } from "next/navigation";
import { getDishById } from "../../../backend/actions/dish";
import { formatMoney } from "../../../backend/staff-format";
import AddToCartButton from "../../../components/addToCartButton/addtocartbutton";
import DishImage from "../../../components/dish-image/dish-image";

// Es un componente de servidor: pide el plato antes de pintar la página
export default async function DishDetailPage({ params }) {
  const { id } = await params;
  // Un id que no sea número haría fallar la consulta
  const dish = /^\d+$/.test(id) ? await getDishById(id) : null;
  if (!dish) {
    notFound();
  }

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10 text-stone-700 sm:py-16">
      <Link href="/food" className="inline-flex min-h-11 items-center text-sm font-medium text-red-800 underline hover:text-red-900">
        ← Volver a la carta
      </Link>

      <article className="mt-4 grid overflow-hidden rounded-2xl border border-stone-200 bg-white md:grid-cols-2">
        <DishImage src={dish.image} alt={dish.name} className="aspect-[4/3] h-full w-full object-cover" />

        <div className="flex flex-col gap-4 p-5 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-red-800">{dish.category}</p>
          <h1 className="text-3xl font-medium text-stone-900">{dish.name}</h1>
          <p className="leading-relaxed">{dish.description}</p>

          {dish.ingredients.length ? (
            <div>
              <h2 className="font-medium text-stone-900">Ingredientes</h2>
              <ul className="ml-5 mt-1 list-disc">
                {dish.ingredients.map((ingredient) => (
                  <li key={ingredient}>{ingredient}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4">
            <p className="text-3xl font-medium tabular-nums text-stone-900">{formatMoney(dish.price)}</p>
            <AddToCartButton dishId={dish._id} imageUrl={dish.image} variant="popup" />
          </div>
        </div>
      </article>
    </section>
  );
}
