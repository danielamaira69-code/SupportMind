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

// "id" llega enlazado desde la página (bind); el actor sale de la SESIÓN.
export async function changeRequestAction(
  id: string,
  _previous: ChangeState,
  formData: FormData,
): Promise<ChangeState> {
  const actor = await requireActor();

  // Solo se envía lo que el formulario trae; "" en agente = dejar sin asignar.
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

  // Refresca el detalle y el listado para mostrar los cambios.
  revalidatePath(`/requests/${id}`);
  revalidatePath("/requests");
  return { status: "ok", message: "Cambios guardados." };
}