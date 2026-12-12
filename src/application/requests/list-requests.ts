import type { RequestRepository } from "@/domain/ports/request-repository";
import { scopeFor, type Actor } from "@/domain/rules/request-access";

export function makeListRequests(deps: { requests: RequestRepository }) {
  return (actor: Actor) => deps.requests.list(scopeFor(actor));
}