"use client";

import Pagination from "../pagination/pagination";

// Tailwind necesita las clases completas escritas, por eso van en un mapa y no se montan con plantillas.
const HIDE_BELOW_CLASS = {
  sm: "hidden sm:table-cell",
  md: "hidden md:table-cell",
  lg: "hidden lg:table-cell",
  xl: "hidden xl:table-cell",
};

function getVisibilityClass(column) {
  return column.hideBelow ? HIDE_BELOW_CLASS[column.hideBelow] || "" : "";
}

/**
 * Tabla reutilizable del panel: cabecera roja de marca, filas con scroll horizontal en móvil
 * y pie con "filas por página" + paginador.
 *
 * columns: [{ key, header, cell(row), hideBelow?: "sm"|"md"|"lg"|"xl", headerClassName?, cellClassName? }]
 * paginator: lo que devuelve usePaginator (usa .visible y .paginationProps)
 */
export default function DataTable({
  columns,
  paginator,
  getRowKey = (row) => row.id,
  onRowClick,
  pageSizeOptions,
  caption,
  className = "",
}) {
  return (
    <div className={className}>
      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-cream-light">
        <table className="min-w-full text-left text-sm">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead className="bg-red-800 text-xs uppercase tracking-wide text-white">
            <tr className="divide-x divide-red-900/60">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`px-4 py-3 font-semibold sm:px-5 ${getVisibilityClass(column)} ${column.headerClassName || ""}`.trim()}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {paginator.visible.map((row) => (
              <tr
                key={getRowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={
                  onRowClick
                    ? (event) => {
                        if (event.key === "Enter" && event.target === event.currentTarget) {
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
                tabIndex={onRowClick ? 0 : undefined}
                className={`divide-x divide-stone-200 transition hover:bg-cream ${
                  onRowClick
                    ? "cursor-pointer focus-visible:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-700"
                    : ""
                }`}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-4 py-3 align-middle sm:px-5 ${getVisibilityClass(column)} ${column.cellClassName || ""}`.trim()}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination {...paginator.paginationProps} pageSizeOptions={pageSizeOptions} />
    </div>
  );
}
