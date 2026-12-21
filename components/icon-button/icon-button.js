// Botón cuadrado con un solo icono (editar, borrar, ver…). Un único sitio para su tamaño,
// colores y foco, así todos los paneles se ven y se comportan igual.
const BASE_CLASS =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition focus:outline-none focus-visible:ring-4 focus-visible:ring-red-700/20 sm:h-9 sm:w-9 [&>svg]:h-5 [&>svg]:w-5";

const TONE_CLASS = {
  neutral: "border-stone-300 text-stone-700 hover:border-red-700 hover:text-red-800",
  danger: "border-red-200 text-red-700 hover:bg-red-50",
};

// `as` permite pintarlo como enlace (por ejemplo StaffLink) sin duplicar estilos.
// Mide 44 px en móvil (zona táctil cómoda) y 36 px desde sm.
export default function IconButton({ label, tone = "neutral", as: Component = "button", className = "", children, ...rest }) {
  const buttonProps = Component === "button" ? { type: "button" } : {};

  return (
    <Component
      {...buttonProps}
      title={label}
      aria-label={label}
      className={`${BASE_CLASS} ${TONE_CLASS[tone]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </Component>
  );
}
