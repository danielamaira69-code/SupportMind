"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import {
  AiUnavailableError,
  ForbiddenError,
  InvalidAssignmentError,
  InvalidTransitionError,
  NotFoundError,
} from "@/domain/errors/app-error";
import { container } from "@/infrastructure/container";
import type {
  AiReplyActionState,
  AiSummaryActionState,
  DraftMutationState,
} from "@/presentation/components/features/requests/comment-form";
import type { ChangeState } from "@/presentation/components/features/requests/request-manage-form";
import { requireActor } from "../../current-actor";

// Traduce los errores esperados del negocio a un mensaje para la pantalla.
// Lo inesperado (caída de la base, un bug) se relanza: no se oculta.
// Nota: en un archivo "use server" solo se exportan funciones async; este
// helper NO se exporta, por eso es válido.
function errorState(error: unknown, options: { showZodMessage: boolean }): ChangeState {
  if (error instanceof ZodError) {
    const message = options.showZodMessage
      ? (error.issues[0]?.message ?? "Datos inválidos.")
      : "Datos inválidos.";
    return { status: "error", message };
  }
  if (error instanceof NotFoundError) {
    return { status: "error", message: "La solicitud no existe o ya no tienes acceso." };
  }
  if (
    error instanceof ForbiddenError ||
    error instanceof InvalidTransitionError ||
    error instanceof InvalidAssignmentError
  ) {
    return { status: "error", message: error.message };
  }
  throw error;
}

// ── Acción 1: cambiar estado, prioridad o agente (3b) ──
export async function changeRequestAction(
  id: string,
  _previous: ChangeState,
  formData: FormData,
): Promise<ChangeState> {
  const actor = await requireActor();

  const input: Record<string, unknown> = {};
  const status = formData.get("status");
  const priority = formData.get("priority");
  if (status) input.status = String(status);
  if (priority) input.priority = String(priority);
  if (formData.has("assignedAgentId")) {
    const agent = String(formData.get("assignedAgentId"));
    input.assignedAgentId = agent === "" ? null : agent;
  }

  try {
    await container.changeRequest(actor, id, input);
  } catch (error) {
    return errorState(error, { showZodMessage: false });
  }

  revalidatePath(`/requests/${id}`);
  revalidatePath("/requests");
  return { status: "ok", message: "Cambios guardados." };
}

// ── Acción 2: publicar un comentario (3c-1) ──
export async function addCommentAction(
  requestId: string,
  _previous: ChangeState,
  formData: FormData,
): Promise<ChangeState> {
  const actor = await requireActor();

  try {
    await container.addComment(actor, requestId, {
      content: String(formData.get("content") ?? ""),
      // Los clientes no ven el selector: llega "PUBLIC" por defecto.
      visibility: String(formData.get("visibility") ?? "PUBLIC"),
    });
  } catch (error) {
    return errorState(error, { showZodMessage: true });
  }

  revalidatePath(`/requests/${requestId}`);
  return { status: "ok", message: "Comentario publicado." };
}

// ── Acción 3: editar título y descripción (3c-2b) ──
export async function editRequestAction(
  id: string,
  _previous: ChangeState,
  formData: FormData,
): Promise<ChangeState> {
  const actor = await requireActor();

  try {
    await container.editRequest(actor, id, {
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? ""),
    });
  } catch (error) {
    return errorState(error, { showZodMessage: true });
  }

  revalidatePath(`/requests/${id}`);
  revalidatePath("/requests");
  return { status: "ok", message: "Solicitud actualizada." };
}

// ── Acción 4: eliminar (borrado lógico) (3c-2b) ──
// No recibe el estado previo ni el formulario: solo necesita el id (enlazado con bind).
export async function deleteRequestAction(id: string): Promise<ChangeState> {
  const actor = await requireActor();

  try {
    await container.deleteRequest(actor, id);
  } catch (error) {
    return errorState(error, { showZodMessage: false });
  }

  revalidatePath("/requests");
  // redirect() lanza una excepción interna de Next.js: por eso va FUERA
  // del try/catch (si no, el catch la atraparía y la navegación fallaría).
  redirect("/requests");
}

// ── Acción 5: reintentar el análisis de IA (etapa 4) ──
export async function retryAnalysisAction(id: string): Promise<void> {
  const actor = await requireActor();

  try {
    await container.retryAnalysis(actor, id);
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) return;
    throw error;
  }

  revalidatePath(`/requests/${id}`);
}

const MODE_SUCCESS_MESSAGE: Record<string, string> = {
  suggest: "Borrador generado. Revísalo y edítalo antes de enviarlo.",
  formal: "Borrador ajustado a tono formal. Revísalo antes de enviarlo.",
  friendly: "Borrador ajustado a tono cercano. Revísalo antes de enviarlo.",
  shorter: "Versión más corta generada. Revísala antes de enviarla.",
  improve: "Redacción mejorada. Revísala antes de enviarla.",
};

// ── Acción 6: generar o ajustar un borrador asistido por IA (etapa 5) ──
export async function generateReplyAction(
  requestId: string,
  previous: AiReplyActionState,
  formData: FormData,
): Promise<AiReplyActionState> {
  const actor = await requireActor();

  const rawMode = formData.get("mode");
  const rawCurrentDraft = formData.get("currentDraft");
  const rawReplaceId = formData.get("replaceDraftId");

  try {
    const result = await container.generateReply(actor, requestId, {
      mode: rawMode ? String(rawMode) : undefined,
      currentDraft: rawCurrentDraft ? String(rawCurrentDraft) : undefined,
      replaceDraftId: rawReplaceId ? String(rawReplaceId) : undefined,
    });
    revalidatePath(`/requests/${requestId}`);
    return {
      status: "success",
      message: MODE_SUCCESS_MESSAGE[result.mode] ?? MODE_SUCCESS_MESSAGE.suggest,
      draft: result.draft,
      draftId: result.draftId,
      mode: result.mode,
      provider: result.provider,
      fallbackUsed: result.fallbackUsed,
      latencyMs: result.latencyMs,
    };
  } catch (error) {
    if (error instanceof ZodError) {
      return {
        ...previous,
        status: "error",
        message: error.issues[0]?.message ?? "No se pudo procesar la solicitud del asistente.",
      };
    }
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      return {
        ...previous,
        status: "error",
        message: "No tienes permiso para usar el asistente en esta solicitud.",
      };
    }
    if (error instanceof AiUnavailableError) {
      return {
        ...previous,
        status: "error",
        message: "No fue posible generar la respuesta. Inténtalo nuevamente.",
      };
    }
    throw error;
  }
}

// ── Acción 7: resumir el contexto de la solicitud para el personal (etapa 5) ──
export async function summarizeContextAction(
  requestId: string,
  previous: AiSummaryActionState,
  _formData: FormData,
): Promise<AiSummaryActionState> {
  void _formData;
  const actor = await requireActor();

  try {
    const result = await container.summarizeContext(actor, requestId);
    return {
      status: "success",
      summary: result.summary,
      keyPoints: result.keyPoints,
      provider: result.provider,
      fallbackUsed: result.fallbackUsed,
      latencyMs: result.latencyMs,
      generatedAt: Date.now(),
    };
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      return {
        ...previous,
        status: "error",
        message: "No tienes permiso para resumir esta solicitud.",
      };
    }
    if (error instanceof AiUnavailableError) {
      return {
        ...previous,
        status: "error",
        message: "No fue posible resumir el contexto. Inténtalo nuevamente.",
      };
    }
    throw error;
  }
}

// ── Acción 8: aprobar y publicar un borrador de IA (etapa 5) ──
export async function publishReplyDraftAction(
  requestId: string,
  _previous: DraftMutationState,
  formData: FormData,
): Promise<DraftMutationState> {
  const actor = await requireActor();
  const draftId = String(formData.get("draftId") ?? "");

  try {
    await container.publishReplyDraft(actor, requestId, draftId, {
      content: String(formData.get("content") ?? ""),
    });
  } catch (error) {
    return errorState(error, { showZodMessage: true });
  }

  revalidatePath(`/requests/${requestId}`);
  return {
    status: "ok",
    message: "Respuesta aprobada y publicada para el cliente.",
    draftId,
  };
}

// ── Acción 9: descartar un borrador pendiente sin publicar (etapa 5) ──
export async function discardReplyDraftAction(
  requestId: string,
  _previous: DraftMutationState,
  formData: FormData,
): Promise<DraftMutationState> {
  const actor = await requireActor();
  const draftId = String(formData.get("draftId") ?? "");

  try {
    await container.discardReplyDraft(actor, requestId, {
      draftId,
      editedText: String(formData.get("editedText") ?? ""),
    });
  } catch (error) {
    return errorState(error, { showZodMessage: true });
  }

  revalidatePath(`/requests/${requestId}`);
  return {
    status: "ok",
    message: "Borrador descartado.",
    draftId,
  };
}

// ── Acción 10: valorar la atención (3c-2c) ──
export async function rateSatisfactionAction(
  id: string,
  _previous: ChangeState,
  formData: FormData,
): Promise<ChangeState> {
  const actor = await requireActor();

  try {
    await container.rateSatisfaction(actor, id, { score: String(formData.get("score") ?? "") });
  } catch (error) {
    return errorState(error, { showZodMessage: true });
  }

  revalidatePath(`/requests/${id}`);
  return { status: "ok", message: "¡Gracias por tu valoración!" };
}
