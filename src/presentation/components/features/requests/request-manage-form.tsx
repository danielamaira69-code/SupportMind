"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { PRIORITIES, type Priority, type RequestStatus } from "@/domain/enums/request";
import { PRIORITY_LABELS, STATUS_LABELS } from "./request-badges";

// Resultado de la acción: la pantalla solo muestra el mensaje.
export type ChangeState = { status: "idle" | "ok" | "error"; message?: string };

type Agent = { id: string; name: string };

type Props = {
  action: (previous: ChangeState, formData: FormData) => Promise<ChangeState>;
  current: {
    status: RequestStatus;
    priority: Priority;
    assignedAgentId: string | null;
    assignedAgentName: string | null;
  };
  statusOptions: RequestStatus[]; // estado actual + los permitidos por el flujo
  assignees: Agent[];
};

const SELECT = "rounded-lg border border-beige-300 bg-white px-3 py-2 text-cocoa-900";
const initialState: ChangeState = { status: "idle" };

export function RequestManageForm({ action, current, statusOptions, assignees }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);

  // Si el agente actual ya no está en la lista (p. ej. fue desactivado),
  // se añade igualmente: así guardar no la deja sin asignar por accidente.
  const agents = [...assignees];
  if (current.assignedAgentId && !agents.some((a) => a.id === current.assignedAgentId)) {
    agents.push({
      id: current.assignedAgentId,
      name: current.assignedAgentName ?? "Agente actual",
    });
  }

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-cocoa-800">
        Estado
        <select name="status" defaultValue={current.status} className={SELECT}>
          {statusOptions.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-cocoa-800">
        Prioridad
        <select name="priority" defaultValue={current.priority} className={SELECT}>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-cocoa-800">
        Agente
        <select name="assignedAgentId" defaultValue={current.assignedAgentId ?? ""} className={SELECT}>
          <option value="">Sin asignar</option>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </label>

      <div className="flex items-center gap-4 sm:col-span-3">
        <button
          type="submit"
          disabled={pending}
          className="flex items-center gap-2 rounded-lg bg-cocoa-800 px-4 py-2 text-sm font-medium text-ivory-50 transition hover:bg-cocoa-700 disabled:opacity-60"
        >
          {pending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          Guardar cambios
        </button>
        <p
          role="status"
          className={`text-sm ${state.status === "error" ? "text-danger" : "text-success"}`}
        >
          {state.message}
        </p>
      </div>
    </form>
  );
}