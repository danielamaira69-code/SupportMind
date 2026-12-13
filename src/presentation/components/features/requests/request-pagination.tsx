import Link from "next/link";

type Props = {
  basePath: string;
  page: number;
  totalPages: number;
  // Filtros activos ya normalizados (solo los que tienen valor).
  query: Record<string, string>;
};

// Construye la URL de una página conservando los filtros.
// La página 1 no lleva ?page=1: queda una URL más limpia.
function hrefFor(basePath: string, query: Record<string, string>, page: number): string {
  const params = new URLSearchParams(query);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

const BUTTON =
  "rounded-lg border border-beige-300 bg-ivory-50 px-4 py-2 text-sm font-medium text-cocoa-800 transition hover:border-latte-300";
const DISABLED = "rounded-lg border border-beige-200 px-4 py-2 text-sm text-cocoa-600 opacity-50";

export function RequestPagination({ basePath, page, totalPages, query }: Props) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Paginación" className="mt-8 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={hrefFor(basePath, query, page - 1)} className={BUTTON}>
          ← Anterior
        </Link>
      ) : (
        <span aria-disabled="true" className={DISABLED}>
          ← Anterior
        </span>
      )}

      <p className="text-sm text-cocoa-600">
        Página {page} de {totalPages}
      </p>

      {page < totalPages ? (
        <Link href={hrefFor(basePath, query, page + 1)} className={BUTTON}>
          Siguiente →
        </Link>
      ) : (
        <span aria-disabled="true" className={DISABLED}>
          Siguiente →
        </span>
      )}
    </nav>
  );
}