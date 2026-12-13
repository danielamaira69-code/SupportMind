import { ForbiddenError, NotFoundError } from "@/domain/errors/app-error";
import type { RequestRepository } from "@/domain/ports/request-repository";
import { canRateSatisfaction, canViewRequest, type Actor } from "@/domain/rules/request-access";
import { rateSatisfactionSchema } from "./schemas";

export function makeRateSatisfaction(deps: { requests: RequestRepository }) {
  return async (actor: Actor, id: string, input: unknown): Promise<void> => {
    const { score } = rateSatisfactionSchema.parse(input);

    const current = await deps.requests.getState(id);
    if (!current || !canViewRequest(actor, current)) throw new NotFoundError();

    // Dueño + resuelta/cerrada + sin valorar antes: todo decidido en domain.
    if (!canRateSatisfaction(actor, current)) throw new ForbiddenError();

    await deps.requests.update(id, {
      data: { satisfactionScore: score },
      history: [{ action: "SATISFACTION_RATED", fromValue: null, toValue: `${score}/5` }],
      actorId: actor.id,
    });
  };
}
