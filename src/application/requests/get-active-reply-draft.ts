import { NotFoundError } from "@/domain/errors/app-error";
import type {
  ActiveReplyDraft,
  ReplyDraftRepository,
} from "@/domain/ports/reply-draft-repository";
import type { RequestRepository } from "@/domain/ports/request-repository";
import { canViewRequest, type Actor } from "@/domain/rules/request-access";
import { canManageRequest } from "@/domain/rules/request-workflow";

export function makeGetActiveReplyDraft(deps: {
  requests: RequestRepository;
  drafts: ReplyDraftRepository;
}) {
  return async (actor: Actor, requestId: string): Promise<ActiveReplyDraft | null> => {
    if (!canManageRequest(actor)) return null;

    const request = await deps.requests.getState(requestId);
    if (!request || !canViewRequest(actor, request)) throw new NotFoundError();

    return deps.drafts.findLatestDraft(requestId);
  };
}
