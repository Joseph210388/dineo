// Casilla visual de una opción marcada o no. Compartida por todos los selectores múltiples.
export default function OptionCheck({ active }) {
  return (
    <span
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 ${
        active ? "border-red-800 bg-red-800 text-white" : "border-stone-300 bg-cream-light"
      }`}
      aria-hidden="true"
    >
      {active ? (
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none">
          <path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
    </span>
  );
}
