import type {
  GeneratedContextSummary,
  SummarizeContext,
} from "@/application/ai/summarize-context";
import { buildSummaryPrompt } from "@/application/ai/summary-prompt";
import { ForbiddenError, NotFoundError } from "@/domain/errors/app-error";
import type { RequestRepository } from "@/domain/ports/request-repository";
import {
  canSeeInternalComments,
  canViewRequest,
  type Actor,
} from "@/domain/rules/request-access";
import { canManageRequest } from "@/domain/rules/request-workflow";

export function makeSummarizeRequestContext(deps: {
  requests: RequestRepository;
  summarize: SummarizeContext;
}) {
  return async (actor: Actor, requestId: string): Promise<GeneratedContextSummary> => {
    if (!canManageRequest(actor)) throw new ForbiddenError();

    const request = await deps.requests.findById(requestId, {
      includeInternalComments: canSeeInternalComments(actor),
      includeAnalysis: true,
    });

    if (!request || !canViewRequest(actor, request)) throw new NotFoundError();

    return deps.summarize(buildSummaryPrompt(request));
  };
}
