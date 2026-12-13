import Link from "next/link";
import { canCreateRequest } from "@/domain/rules/request-access";
import { container } from "@/infrastructure/container";
import { RequestFiltersForm } from "@/presentation/components/features/requests/request-filters";
import { RequestPagination } from "@/presentation/components/features/requests/request-pagination";
import {
  PriorityBadge,
  StatusBadge,
} from "@/presentation/components/features/requests/request-badges";
import { formatDateTime } from "@/presentation/format";
import { requireActor } from "../current-actor";

// El listado depende del rol y de la URL: se renderiza en cada petición.
export const instant = false;

const BASE_PATH = "/requests";

// En Next.js 16 searchParams es una Promise: hay que esperarla con await.
type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function RequestsPage({ searchParams }: Props) {
  const actor = await requireActor();
  const rawParams = await searchParams;

  // El caso de uso valida la URL y devuelve los filtros ya normalizados.
  const { items, total, page, pageSize, totalPages, filters } =
    await container.listRequests(actor, rawParams);

  // Filtros activos, para conservarlos al cambiar de página.
  const query: Record<string, string> = {};
  if (filters.status) query.status = filters.status;
  if (filters.priority) query.priority = filters.priority;
  if (filters.search) query.search = filters.search;
  const hasFilters = Object.keys(query).length > 0;

  // "Mostrando 11–20 de 37"
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold">
          {actor.role === "CLIENT" ? "Mis solicitudes" : "Solicitudes"}
        </h1>
        {canCreateRequest(actor) && (
          <Link
            href="/requests/new"
            className="rounded-lg bg-cocoa-800 px-4 py-2 text-sm font-medium text-ivory-50 transition hover:bg-cocoa-700"
          >
            Nueva solicitud
          </Link>
        )}
      </header>

      <RequestFiltersForm basePath={BASE_PATH} current={filters} />

      <p role="status" className="mt-6 text-sm text-cocoa-600">
        {total === 0 ? "Sin resultados" : `Mostrando ${from}–${to} de ${total}`}
      </p>

      {items.length === 0 ? (
        <p className="mt-4 rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-8 text-center text-cocoa-600">
          {hasFilters ? "Ninguna solicitud coincide con esos filtros." : "Aún no hay solicitudes."}
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {items.map((r) => (
            <li key={r.id}>
              <Link
                href={`/requests/${r.id}`}
                className="block rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-5 shadow-[var(--shadow-card)] transition hover:border-latte-300"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={r.status} />
                  <PriorityBadge priority={r.priority} />
                </div>
                <h2 className="mt-2 text-lg font-semibold">{r.title}</h2>
                <p className="mt-1 text-sm text-cocoa-600">
                  {r.customerName} · {formatDateTime(r.createdAt)}
                  {r.assignedAgentName ? ` · Agente: ${r.assignedAgentName}` : " · Sin asignar"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <RequestPagination basePath={BASE_PATH} page={page} totalPages={totalPages} query={query} />
    </main>
  );
}