import { describe, expect, it } from "vitest";
import {
  canCreateRequest,
  canDeleteRequest,
  canEditRequest,
  canRateSatisfaction,
  canSeeInternalComments,
  canViewRequest,
  scopeFor,
} from "./request-access";

const admin = { id: "admin-1", role: "ADMIN" as const };
const agent = { id: "agent-1", role: "AGENT" as const };
const otherAgent = { id: "agent-2", role: "AGENT" as const };
const client = { id: "client-1", role: "CLIENT" as const };
const otherClient = { id: "client-2", role: "CLIENT" as const };

describe("reglas de acceso a solicitudes", () => {
  it("calcula el scope correcto por rol", () => {
    expect(scopeFor(admin)).toEqual({ kind: "all" });
    expect(scopeFor(agent)).toEqual({ kind: "agent", userId: "agent-1" });
    expect(scopeFor(client)).toEqual({ kind: "customer", userId: "client-1" });
  });

  it("permite crear solicitudes solo a CLIENT", () => {
    expect(canCreateRequest(client)).toBe(true);
    expect(canCreateRequest(agent)).toBe(false);
    expect(canCreateRequest(admin)).toBe(false);
  });

  it("controla visibilidad por rol y asignación", () => {
    const unassignedReq = { customerId: "client-1", assignedAgentId: null };
    const assignedToAgentReq = { customerId: "client-1", assignedAgentId: "agent-1" };
    const assignedToOtherReq = { customerId: "client-1", assignedAgentId: "agent-2" };

    expect(canViewRequest(admin, assignedToOtherReq)).toBe(true);
    expect(canViewRequest(client, unassignedReq)).toBe(true);
    expect(canViewRequest(otherClient, unassignedReq)).toBe(false);
    expect(canViewRequest(agent, unassignedReq)).toBe(true);
    expect(canViewRequest(agent, assignedToAgentReq)).toBe(true);
    expect(canViewRequest(agent, assignedToOtherReq)).toBe(false);
    expect(canViewRequest(otherAgent, assignedToAgentReq)).toBe(false);
  });

  it("restringe comentarios internos al personal", () => {
    expect(canSeeInternalComments(admin)).toBe(true);
    expect(canSeeInternalComments(agent)).toBe(true);
    expect(canSeeInternalComments(client)).toBe(false);
  });

  it("aplica reglas de edición y borrado según estado y rol", () => {
    const newClientReq = { status: "NEW" as const, customerId: "client-1", assignedAgentId: null };
    const inProgressClientReq = {
      status: "IN_PROGRESS" as const,
      customerId: "client-1",
      assignedAgentId: "agent-1",
    };
    const closedReq = {
      status: "CLOSED" as const,
      customerId: "client-1",
      assignedAgentId: "agent-1",
    };

    expect(canEditRequest(client, newClientReq)).toBe(true);
    expect(canEditRequest(client, inProgressClientReq)).toBe(false);
    expect(canEditRequest(client, closedReq)).toBe(false);
    expect(canEditRequest(agent, inProgressClientReq)).toBe(true);
    expect(canEditRequest(agent, closedReq)).toBe(false);
    expect(canEditRequest(admin, closedReq)).toBe(false);
    expect(canEditRequest(admin, inProgressClientReq)).toBe(true);

    expect(canDeleteRequest(client, newClientReq)).toBe(true);
    expect(canDeleteRequest(client, inProgressClientReq)).toBe(false);
    expect(canDeleteRequest(agent, newClientReq)).toBe(false);
    expect(canDeleteRequest(admin, closedReq)).toBe(true);
  });

  it("permite valorar satisfacción solo una vez al cliente dueño en RESOLVED o CLOSED", () => {
    const base = { customerId: "client-1", assignedAgentId: "agent-1", satisfactionScore: null };

    expect(canRateSatisfaction(client, { ...base, status: "RESOLVED" })).toBe(true);
    expect(canRateSatisfaction(client, { ...base, status: "CLOSED" })).toBe(true);
    expect(canRateSatisfaction(client, { ...base, status: "IN_PROGRESS" })).toBe(false);
    expect(canRateSatisfaction(client, { ...base, status: "RESOLVED", satisfactionScore: 5 })).toBe(
      false,
    );
    expect(canRateSatisfaction(otherClient, { ...base, status: "RESOLVED" })).toBe(false);
    expect(canRateSatisfaction(agent, { ...base, status: "RESOLVED" })).toBe(false);
  });
});