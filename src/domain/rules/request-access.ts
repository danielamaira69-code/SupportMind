
import type { Role } from "@/domain/enums/role";

// "Actor" = la persona que ejecuta la acción. Siempre sale de la sesión
// del servidor, nunca de un formulario.
export interface Actor {
  id: string;
  role: Role;
}

// Qué subconjunto de solicitudes puede ver cada rol.
export type RequestScope =
  | { kind: "all" }                          // administrador
  | { kind: "customer"; userId: string }     // cliente: solo las suyas
  | { kind: "agent"; userId: string };       // agente: asignadas a él + sin asignar

export function scopeFor(actor: Actor): RequestScope {
  switch (actor.role) {
    case "ADMIN":
      return { kind: "all" };
    case "AGENT":
      return { kind: "agent", userId: actor.id };
    case "CLIENT":
      return { kind: "customer", userId: actor.id };
  }
}

// Solo los clientes abren solicitudes.
export function canCreateRequest(actor: Actor): boolean {
  return actor.role === "CLIENT";
}

// Permiso sobre UNA solicitud concreta (misma lógica que scopeFor).
export function canViewRequest(
  actor: Actor,
  request: { customerId: string; assignedAgentId: string | null },
): boolean {
  switch (actor.role) {
    case "ADMIN":
      return true;
    case "CLIENT":
      return request.customerId === actor.id;
    case "AGENT":
      return request.assignedAgentId === null || request.assignedAgentId === actor.id;
  }
}

// Los comentarios internos son solo para el personal.
export function canSeeInternalComments(actor: Actor): boolean {
  return actor.role !== "CLIENT";
}