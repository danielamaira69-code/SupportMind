"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import {
  ForbiddenError,
  InvalidAssignmentError,
  InvalidTransitionError,
  NotFoundError,
} from "@/domain/errors/app-error";
import { container } from "@/infrastructure/container";
import type { ChangeState } from "@/presentation/components/features/requests/request-manage-form";
import { requireActor } from "../../current-actor";

// ── Acción 1: cambiar estado, prioridad o agente (la de la 3b) ──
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
    if (error instanceof ZodError) return { status: "error", message: "Datos inválidos." };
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

  revalidatePath(`/requests/${id}`);
  revalidatePath("/requests");
  return { status: "ok", message: "Cambios guardados." };
}

// ── Acción 2 (NUEVA): publicar un comentario ──
export async function addCommentAction(
  requestId: string,
  _previous: ChangeState,
  formData: FormData,
): Promise<ChangeState> {
  const actor = await requireActor();

  try {
    await container.addComment(actor, requestId, {
      content: String(formData.get("content") ?? ""),
      // Los clientes no ven el selector, así que no envían el campo
      // y llega "PUBLIC" por defecto.
      visibility: String(formData.get("visibility") ?? "PUBLIC"),
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return { status: "error", message: error.issues[0]?.message ?? "Datos inválidos." };
    }
    if (error instanceof NotFoundError) {
      return { status: "error", message: "La solicitud no existe o ya no tienes acceso." };
    }
    if (error instanceof ForbiddenError) return { status: "error", message: error.message };
    throw error;
  }

  // Refresca el detalle para que el comentario aparezca en la lista.
  revalidatePath(`/requests/${requestId}`);
  return { status: "ok", message: "Comentario publicado." };
}