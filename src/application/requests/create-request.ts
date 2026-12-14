//La regla: valida y comprueba el permiso
import { ForbiddenError } from "@/domain/errors/app-error";
import type { JobQueue } from "@/domain/ports/job-queue";
import type { RequestRepository } from "@/domain/ports/request-repository";
import { canCreateRequest, type Actor } from "@/domain/rules/request-access";
import { createRequestSchema } from "./schemas";

export function makeCreateRequest(deps: { requests: RequestRepository; queue: JobQueue }) {
  return async (actor: Actor, input: unknown): Promise<{ id: string }> => {
    if (!canCreateRequest(actor)) throw new ForbiddenError();

    const data = createRequestSchema.parse(input);

    // El cliente sale de la SESIÓN (actor.id), nunca del formulario:
    // nadie puede crear una solicitud a nombre de otra persona.
    const created = await deps.requests.create({ ...data, customerId: actor.id });

    // Se encola el análisis de IA. Si la cola falla NO se pierde la solicitud
    // del cliente: ya está guardada con aiStatus PENDING, y el barrido del
    // worker la encolará más tarde.
    try {
      await deps.queue.enqueueAnalysis(created.id);
    } catch {
      // Intencional: el barrido se encarga.
    }

    return created;
  };
}
