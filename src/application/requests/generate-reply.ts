import { z } from "zod";
import type { GenerateReply, GeneratedReply } from "@/application/ai/generate-reply";
import { buildReplyPrompt } from "@/application/ai/reply-prompt";
import { REPLY_MODES, type ReplyMode } from "@/domain/enums/reply-assistant";
import { ForbiddenError, NotFoundError } from "@/domain/errors/app-error";
import type { ReplyDraftRepository } from "@/domain/ports/reply-draft-repository";
import type { RequestRepository } from "@/domain/ports/request-repository";
import { canViewRequest, type Actor } from "@/domain/rules/request-access";
import { canManageRequest } from "@/domain/rules/request-workflow";

const generateReplyInputSchema = z
  .object({
    mode: z.enum(REPLY_MODES).default("suggest"),
    currentDraft: z.string().trim().max(2000).optional(),
    replaceDraftId: z.string().uuid().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.mode === "improve" && !data.currentDraft) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["currentDraft"],
        message: "Escribe o genera primero un borrador para mejorar su redacción.",
      });
    }
  });

export function makeGenerateReply(deps: {
  requests: RequestRepository;
  generate: GenerateReply;
  drafts: ReplyDraftRepository;
}) {
  return async (
    actor: Actor,
    requestId: string,
    input: unknown = {},
  ): Promise<GeneratedReply & { draftId: string; mode: ReplyMode }> => {
    // La generación de respuestas está reservada al personal de soporte.
    if (!canManageRequest(actor)) throw new ForbiddenError();

    const parsed = generateReplyInputSchema.parse(input ?? {});

    // No se consultan comentarios internos: el contexto solo incluye
    // la conversación pública que el cliente también puede consultar.
    const request = await deps.requests.findById(requestId, {
      includeInternalComments: false,
      includeAnalysis: true,
    });

    if (!request || !canViewRequest(actor, request)) throw new NotFoundError();

    const previousDrafts =
      parsed.mode === "suggest" ? await deps.drafts.findRecentTexts(requestId, 3) : [];

    const generated = await deps.generate(
      buildReplyPrompt(request, {
        previousDrafts,
        mode: parsed.mode,
        currentDraft: parsed.currentDraft,
      }),
    );

    // Solo descartamos el borrador reemplazado después de que la IA responde:
    // si la generación falla, el agente conserva su borrador actual intacto.
    if (parsed.replaceDraftId) {
      await deps.drafts.discard({
        id: parsed.replaceDraftId,
        requestId,
        editedText: parsed.currentDraft,
      });
    }

    // Cada ejecución crea un borrador independiente para conservar trazabilidad.
    const saved = await deps.drafts.create({
      requestId,
      createdById: actor.id,
      suggestedText: generated.draft,
      provider: generated.provider,
      model: generated.model,
      latencyMs: generated.latencyMs,
      fallbackUsed: generated.fallbackUsed,
    });

    return { ...generated, draftId: saved.id, mode: parsed.mode };
  };
}
