import type { RequestDetail } from "@/domain/entities/request";
import type { Actor } from "@/domain/rules/request-access";
import { allowedStatuses, canManageRequest } from "@/domain/rules/request-workflow";
import { container } from "@/infrastructure/container";
import { RequestManageForm } from "@/presentation/components/features/requests/request-manage-form";
import { changeRequestAction } from "./actions";

// Panel de gestión: solo existe para agentes y administradores.
export async function ManagePanel({ actor, request }: { actor: Actor; request: RequestDetail }) {
  if (!canManageRequest(actor)) return null;

  const assignees = await container.getAssignableAgents(actor);

  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">Gestión</h2>
      <div className="mt-3 rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-5 shadow-[var(--shadow-card)]">
        <RequestManageForm
          // La key reinicia el formulario cuando los datos cambian tras guardar.
          key={`${request.status}-${request.priority}-${request.assignedAgentId ?? "none"}`}
          action={changeRequestAction.bind(null, request.id)}
          current={{
            status: request.status,
            priority: request.priority,
            assignedAgentId: request.assignedAgentId,
            assignedAgentName: request.assignedAgentName,
          }}
          statusOptions={allowedStatuses(request.status)}
          assignees={assignees}
        />
      </div>
    </section>
  );
}