import { ForbiddenError, NotFoundError } from "@/domain/errors/app-error";
import type { RequestRepository } from "@/domain/ports/request-repository";
import { canDeleteRequest, canViewRequest, type Actor } from "@/domain/rules/request-access";

// Borrado LÓGICO: la fila no se elimina, solo recibe una fecha en deletedAt.
// Todas las consultas ya excluyen las filas con deletedAt, así que deja de
// verse, pero el rastro (quién la eliminó y cuándo) se conserva.
export function makeDeleteRequest(deps: { requests: RequestRepository }) {
  return async (actor: Actor, id: string): Promise<void> => {
    const current = await deps.requests.getState(id);
    if (!current || !canViewRequest(actor, current)) throw new NotFoundError();

    if (!canDeleteRequest(actor, current)) throw new ForbiddenError();

    await deps.requests.update(id, {
      data: { deletedAt: new Date() },
      history: [{ action: "DELETED", fromValue: null, toValue: null }],
      actorId: actor.id,
    });
  };
}
