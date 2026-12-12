import {
  ForbiddenError,
  InvalidAssignmentError,
  InvalidTransitionError,
  NotFoundError,
} from "@/domain/errors/app-error";
import type { RequestChange, RequestRepository } from "@/domain/ports/request-repository";
import type { UserRepository } from "@/domain/ports/user-repository";
import { canViewRequest, type Actor } from "@/domain/rules/request-access";
import { canAssign, canManageRequest, canTransition } from "@/domain/rules/request-workflow";
import { changeRequestSchema } from "./schemas";

const UNASSIGNED = "Sin asignar";

export function makeChangeRequest(deps: {
  requests: RequestRepository;
  users: UserRepository;
}) {
  return async (actor: Actor, id: string, input: unknown): Promise<void> => {
    const wanted = changeRequestSchema.parse(input);

    // 1) ¿Existe y puede verla? Si no, 404 (no se revela su existencia).
    const current = await deps.requests.getState(id);
    if (!current || !canViewRequest(actor, current)) throw new NotFoundError();

    // 2) ¿Puede gestionarla? (los clientes no)
    if (!canManageRequest(actor)) throw new ForbiddenError();

    const data: RequestChange["data"] = {};
    const history: RequestChange["history"] = [];

    // ── ESTADO: respeta el flujo y marca la fecha de resolución ──
    if (wanted.status !== undefined && wanted.status !== current.status) {
      if (!canTransition(current.status, wanted.status)) throw new InvalidTransitionError();
      data.status = wanted.status;
      if (wanted.status === "RESOLVED") data.resolvedAt = new Date();
      else if (current.status === "RESOLVED" && wanted.status !== "CLOSED") data.resolvedAt = null;
      history.push({ action: "STATUS_CHANGED", fromValue: current.status, toValue: wanted.status });
    }

    // ── PRIORIDAD ──
    if (wanted.priority !== undefined && wanted.priority !== current.priority) {
      data.priority = wanted.priority;
      history.push({ action: "PRIORITY_CHANGED", fromValue: current.priority, toValue: wanted.priority });
    }

    // ── ASIGNACIÓN: el historial guarda los NOMBRES de ese momento ──
    if (wanted.assignedAgentId !== undefined && wanted.assignedAgentId !== current.assignedAgentId) {
      if (!canAssign(actor, current.assignedAgentId, wanted.assignedAgentId)) {
        throw new ForbiddenError();
      }
      let targetName = UNASSIGNED;
      if (wanted.assignedAgentId !== null) {
        const agent = await deps.users.findActiveAgent(wanted.assignedAgentId);
        if (!agent) throw new InvalidAssignmentError();
        targetName = agent.name;
      }
      data.assignedAgentId = wanted.assignedAgentId;
      history.push({
        action: "ASSIGNED",
        fromValue: current.assignedAgentName ?? UNASSIGNED,
        toValue: targetName,
      });
    }

    // Si no cambió nada, no se escribe nada (ni historial vacío).
    if (history.length === 0) return;
    await deps.requests.update(id, { data, history, actorId: actor.id });
  };
}