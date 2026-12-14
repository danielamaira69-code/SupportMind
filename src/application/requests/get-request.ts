import { NotFoundError } from "@/domain/errors/app-error";
import type { RequestRepository } from "@/domain/ports/request-repository";
import {
  canSeeInternalComments,
  canViewRequest,
  type Actor,
} from "@/domain/rules/request-access";
import { canManageRequest } from "@/domain/rules/request-workflow";

export function makeGetRequest(deps: { requests: RequestRepository }) {
  return async (actor: Actor, id: string) => {
    // Los comentarios internos ni siquiera se piden a la base si el actor
    // es cliente: los datos ocultos nunca salen de la consulta.
    // Igual con el análisis de IA: es material interno del personal.
    const request = await deps.requests.findById(id, {
      includeInternalComments: canSeeInternalComments(actor),
      includeAnalysis: canManageRequest(actor),
    });

    // "No existe" y "no es tuya" dan LA MISMA respuesta (404). Así nadie
    // puede adivinar qué identificadores existen.
    if (!request || !canViewRequest(actor, request)) throw new NotFoundError();
    return request;
  };
}