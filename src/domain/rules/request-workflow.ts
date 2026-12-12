import type { RequestStatus } from "@/domain/enums/request";
import type { Actor } from "./request-access";

// A qué estados se puede pasar desde cada uno. CLOSED es final.
const TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  NEW: ["PENDING", "IN_PROGRESS"],
  PENDING: ["IN_PROGRESS", "RESOLVED"],
  IN_PROGRESS: ["PENDING", "RESOLVED"],
  RESOLVED: ["IN_PROGRESS", "CLOSED"], // IN_PROGRESS = reabrir
  CLOSED: [],
};

export function canTransition(from: RequestStatus, to: RequestStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

// Opciones que debe ofrecer la pantalla: el estado actual + los permitidos.
export function allowedStatuses(current: RequestStatus): RequestStatus[] {
  return [current, ...TRANSITIONS[current]];
}

// Solo el personal gestiona solicitudes.
export function canManageRequest(actor: Actor): boolean {
  return actor.role === "ADMIN" || actor.role === "AGENT";
}

// Reglas de asignación:
//  - Administrador: a cualquiera, o dejarla sin asignar.
//  - Agente: solo puede TOMAR una solicitud libre o LIBERAR una propia.
export function canAssign(
  actor: Actor,
  currentAgentId: string | null,
  targetAgentId: string | null,
): boolean {
  if (actor.role === "ADMIN") return true;
  if (actor.role === "AGENT") {
    const takesFreeOne = targetAgentId === actor.id && currentAgentId === null;
    const releasesOwn = targetAgentId === null && currentAgentId === actor.id;
    return takesFreeOne || releasesOwn;
  }
  return false;
}