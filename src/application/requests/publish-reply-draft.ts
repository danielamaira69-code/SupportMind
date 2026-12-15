import { z } from "zod";
import { ForbiddenError, NotFoundError } from "@/domain/errors/app-error";
import type { ReplyDraftRepository } from "@/domain/ports/reply-draft-repository";
import type { RequestRepository } from "@/domain/ports/request-repository";
import { canViewRequest, type Actor } from "@/domain/rules/request-access";
import { canManageRequest } from "@/domain/rules/request-workflow";

const publishSchema = z.object({
  content: z.string().trim().min(1, "Escribe una respuesta").max(2000),
});

export function makePublishReplyDraft(deps: {
  requests: RequestRepository;
  drafts: ReplyDraftRepository;
}) {
  return async (actor: Actor, requestId: string, draftId: string, input: unknown) => {
    if (!canManageRequest(actor)) throw new ForbiddenError();
    const { content } = publishSchema.parse(input);
    const request = await deps.requests.getState(requestId);
    if (!request || !canViewRequest(actor, request)) throw new NotFoundError();

    const published = await deps.drafts.publish({
      id: draftId,
      requestId,
      actorId: actor.id,
      content,
    });
    if (!published) throw new NotFoundError();
  };
}
