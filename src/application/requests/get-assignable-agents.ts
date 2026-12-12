import type { UserRepository } from "@/domain/ports/user-repository";
import type { Actor } from "@/domain/rules/request-access";

export function makeGetAssignableAgents(deps: { users: UserRepository }) {
  return async (actor: Actor) => {
    if (actor.role === "ADMIN") return deps.users.listActiveAgents();
    if (actor.role === "AGENT") {
      const me = await deps.users.findActiveAgent(actor.id);
      return me ? [me] : [];
    }
    return [];
  };
}