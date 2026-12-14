import type { GenerateReply, GeneratedReply } from "@/application/ai/generate-reply";
import { buildReplyPrompt } from "@/application/ai/reply-prompt";
import { ForbiddenError, NotFoundError } from "@/domain/errors/app-error";
import type { RequestRepository } from "@/domain/ports/request-repository";
import { canViewRequest, type Actor } from "@/domain/rules/request-access";
import { canManageRequest } from "@/domain/rules/request-workflow";

export function makeGenerateReply(deps: {
  requests: RequestRepository;
  generate: GenerateReply;
}) {
  return async (actor: Actor, requestId: string): Promise<GeneratedReply> => {
    // La generación de respuestas está reservada al personal de soporte.
    if (!canManageRequest(actor)) throw new ForbiddenError();

    // No se consultan comentarios internos: el contexto solo incluye
    // la conversación pública que el cliente también puede consultar.
    const request = await deps.requests.findById(requestId, {
      includeInternalComments: false,
      includeAnalysis: true,
    });

    if (!request || !canViewRequest(actor, request)) throw new NotFoundError();

    return deps.generate(buildReplyPrompt(request));
  };
}
