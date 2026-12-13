import type { RequestRepository } from "@/domain/ports/request-repository";
import { totalPagesFor } from "@/domain/entities/pagination";
import { scopeFor, type Actor } from "@/domain/rules/request-access";
import { listRequestsSchema } from "./schemas";

export function makeListRequests(deps: { requests: RequestRepository }) {
  return async (actor: Actor, input: unknown) => {
    const { page, pageSize, ...filters } = listRequestsSchema.parse(input);

    // El alcance SIEMPRE sale del actor. Los filtros de la URL solo
    // estrechan lo que ya puede ver; nunca lo amplían.
    const scope = scopeFor(actor);

    let result = await deps.requests.list(scope, filters, { page, pageSize });

    // Si piden una página que no existe (?page=999), se muestra la última.
    // Se repite la consulta solo en este caso raro.
    const totalPages = totalPagesFor(result.total, pageSize);
    const safePage = Math.min(page, totalPages);
    if (safePage !== page) {
      result = await deps.requests.list(scope, filters, { page: safePage, pageSize });
    }

    // Se devuelven también los filtros ya normalizados: la pantalla muestra
    // lo que realmente se aplicó, no lo que venía en la URL.
    return { ...result, page: safePage, pageSize, totalPages, filters };
  };
}