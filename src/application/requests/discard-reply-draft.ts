import { z } from "zod";
import { ForbiddenError, NotFoundError } from "@/domain/errors/app-error";
import type { ReplyDraftRepository } from "@/domain/ports/reply-draft-repository";
import type { RequestRepository } from "@/domain/ports/request-repository";
import { canViewRequest, type Actor } from "@/domain/rules/request-access";
import { canManageRequest } from "@/domain/rules/request-workflow";

const discardSchema = z.object({
  draftId: z.string().uuid(),
  editedText: z.string().trim().max(2000).optional(),
});

export function makeDiscardReplyDraft(deps: {
  requests: RequestRepository;
  drafts: ReplyDraftRepository;
}) {
  return async (actor: Actor, requestId: string, input: unknown): Promise<void> => {
    if (!canManageRequest(actor)) throw new ForbiddenError();

    const { draftId, editedText } = discardSchema.parse(input);
    const request = await deps.requests.getState(requestId);
    if (!request || !canViewRequest(actor, request)) throw new NotFoundError();

    const discarded = await deps.drafts.discard({
      id: draftId,
      requestId,
      editedText: editedText || undefined,
    });
    if (!discarded) throw new NotFoundError();
  };
}
