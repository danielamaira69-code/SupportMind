import { ForbiddenError, NotFoundError } from "@/domain/errors/app-error";
import type { RequestRepository } from "@/domain/ports/request-repository";
import { canEditRequest, canViewRequest, type Actor } from "@/domain/rules/request-access";
import { editRequestSchema } from "./schemas";

// Qué campos cambiaron, en palabras: es lo que se guarda en el historial.
function describeChange(titleChanged: boolean, descriptionChanged: boolean): string {
  if (titleChanged && descriptionChanged) return "título y descripción";
  return titleChanged ? "título" : "descripción";
}

export function makeEditRequest(deps: { requests: RequestRepository }) {
  return async (actor: Actor, id: string, input: unknown): Promise<void> => {
    const wanted = editRequestSchema.parse(input);

    // 1) ¿Existe y puede verla? Si no, 404 (no se revela su existencia).
    const current = await deps.requests.getState(id);
    if (!current || !canViewRequest(actor, current)) throw new NotFoundError();

    // 2) ¿Puede editarla? La regla vive en domain, no en la pantalla.
    if (!canEditRequest(actor, current)) throw new ForbiddenError();

    // 3) Solo se escribe lo que realmente cambió.
    const titleChanged = wanted.title !== current.title;
    const descriptionChanged = wanted.description !== current.description;
    if (!titleChanged && !descriptionChanged) return;

    await deps.requests.update(id, {
      data: {
        ...(titleChanged && { title: wanted.title }),
        ...(descriptionChanged && { description: wanted.description }),
      },
      history: [
        {
          action: "EDITED",
          fromValue: null,
          toValue: describeChange(titleChanged, descriptionChanged),
        },
      ],
      actorId: actor.id,
    });
  };
}
