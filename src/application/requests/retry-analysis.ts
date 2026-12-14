import { ForbiddenError, NotFoundError } from "@/domain/errors/app-error";
import type { AnalysisRepository } from "@/domain/ports/analysis-repository";
import type { JobQueue } from "@/domain/ports/job-queue";
import type { RequestRepository } from "@/domain/ports/request-repository";
import { canViewRequest, type Actor } from "@/domain/rules/request-access";
import { canManageRequest } from "@/domain/rules/request-workflow";

export function makeRetryAnalysis(deps: {
  requests: RequestRepository;
  analysis: AnalysisRepository;
  queue: JobQueue;
}) {
  return async (actor: Actor, id: string): Promise<void> => {
    const current = await deps.requests.getState(id);

    if (!current || !canViewRequest(actor, current)) {
      throw new NotFoundError();
    }

    if (!canManageRequest(actor)) {
      throw new ForbiddenError();
    }

    const reset = await deps.analysis.resetForRetry(id);

    if (!reset) return;

    await deps.queue.enqueueAnalysis(id);
  };
}