import { z } from "zod";
import { AppError } from "@/domain/errors/app-error";
import type { DashboardActorScope, DashboardRepository } from "@/domain/ports/dashboard-repository";

const inputSchema = z.object({
  days: z.number().int().min(1).max(90).optional().default(14),
});

export function makeGetDashboardOverview(deps: { dashboard: DashboardRepository }) {
  return async function getDashboardOverview(
    actor: DashboardActorScope | null,
    rawInput: unknown = {},
  ) {
    // Exigimos sesión válida antes de consultar indicadores.
    if (!actor?.userId || !actor.role) {
      throw new AppError("Debes iniciar sesión para ver el panel.");
    }

    const parsed = inputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new AppError("Parámetros de consulta no válidos.");
    }

    return deps.dashboard.getOverview(
      { userId: actor.userId, role: actor.role },
      parsed.data.days,
    );
  };
}