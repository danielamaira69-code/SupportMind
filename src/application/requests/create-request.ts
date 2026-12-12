//La regla: valida y comprueba el permiso
import { ForbiddenError } from "@/domain/errors/app-error";
import type { RequestRepository } from "@/domain/ports/request-repository";
import { canCreateRequest, type Actor } from "@/domain/rules/request-access";
import { createRequestSchema } from "./schemas";

export function makeCreateRequest(deps: { requests: RequestRepository }) {
  return async (actor: Actor, input: unknown): Promise<{ id: string }> => {
    if (!canCreateRequest(actor)) throw new ForbiddenError();

    const data = createRequestSchema.parse(input);

    // El cliente sale de la SESIÓN (actor.id), nunca del formulario:
    // nadie puede crear una solicitud a nombre de otra persona.
    return deps.requests.create({ ...data, customerId: actor.id });
  };
}