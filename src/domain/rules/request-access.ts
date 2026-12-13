import type { RequestStatus } from "@/domain/enums/request";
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

// Datos mínimos de una solicitud para decidir permisos sobre ella.
interface OwnedRequest {
  status: RequestStatus;
  customerId: string;
  assignedAgentId: string | null;
}

// ── EDITAR título y descripción ──
//  - Nadie edita una solicitud cerrada.
//  - Administrador: siempre.
//  - Agente: solo las que tiene asignadas.
//  - Cliente: solo las suyas y mientras nadie las haya empezado (NEW);
//    después, el contenido ya es parte del trabajo del equipo.
export function canEditRequest(actor: Actor, request: OwnedRequest): boolean {
  if (request.status === "CLOSED") return false;
  switch (actor.role) {
    case "ADMIN":
      return true;
    case "AGENT":
      return request.assignedAgentId === actor.id;
    case "CLIENT":
      return request.customerId === actor.id && request.status === "NEW";
  }
}

// ── ELIMINAR (borrado lógico) ──
//  - Administrador: cualquiera.
//  - Cliente: solo la suya mientras sea NEW (la retira antes de que la atiendan).
//  - Agente: no elimina; eso queda para el administrador.
export function canDeleteRequest(actor: Actor, request: OwnedRequest): boolean {
  switch (actor.role) {
    case "ADMIN":
      return true;
    case "CLIENT":
      return request.customerId === actor.id && request.status === "NEW";
    case "AGENT":
      return false;
  }
}

// ── VALORAR la atención ──
// Solo el cliente dueño, cuando la solicitud ya se resolvió o cerró,
// y una única vez (no se puede cambiar la nota después).
export function canRateSatisfaction(
  actor: Actor,
  request: OwnedRequest & { satisfactionScore: number | null },
): boolean {
  return (
    actor.role === "CLIENT" &&
    request.customerId === actor.id &&
    (request.status === "RESOLVED" || request.status === "CLOSED") &&
    request.satisfactionScore === null
  );
}