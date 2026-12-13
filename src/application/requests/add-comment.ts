import { ForbiddenError, NotFoundError } from "@/domain/errors/app-error";
import type { RequestRepository } from "@/domain/ports/request-repository";
import {
  canSeeInternalComments,
  canViewRequest,
  type Actor,
} from "@/domain/rules/request-access";
import { addCommentSchema } from "./schemas";

export function makeAddComment(deps: { requests: RequestRepository }) {
  return async (actor: Actor, requestId: string, input: unknown): Promise<void> => {
    // 1) Validar lo que escribió el usuario (lanza ZodError si es inválido).
    const data = addCommentSchema.parse(input);

    // 2) ¿Existe y puede verla? Si no, 404: no revelamos que existe.
    const request = await deps.requests.getState(requestId);
    if (!request || !canViewRequest(actor, request)) throw new NotFoundError();

    // 3) Solo el personal puede escribir comentarios internos.
    //    Esta comprobación es la que protege aunque se manipule el formulario.
    if (data.visibility === "INTERNAL" && !canSeeInternalComments(actor)) {
      throw new ForbiddenError();
    }

    // El autor sale de la SESIÓN (actor.id), nunca del formulario.
    await deps.requests.addComment({
      requestId,
      authorId: actor.id,
      content: data.content,
      visibility: data.visibility,
    });
  };
}