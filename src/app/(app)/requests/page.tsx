import Link from "next/link";
import { canCreateRequest } from "@/domain/rules/request-access";
import { container } from "@/infrastructure/container";
import {
  PriorityBadge,
  StatusBadge,
} from "@/presentation/components/features/requests/request-badges";
import { formatDateTime } from "@/presentation/format";
import { requireActor } from "../current-actor";
// El listado depende del rol del usuario: se renderiza en cada petición.
export const instant = false;

export default async function RequestsPage() {
  const actor = await requireActor();
  // El caso de uso ya devuelve solo lo que este rol puede ver.
  const requests = await container.listRequests(actor);

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold">
          {actor.role === "CLIENT" ? "Mis solicitudes" : "Solicitudes"}
        </h1>
        {canCreateRequest(actor) && (
          <Link
            href="/requests/new"
            className="rounded-lg bg-cocoa-800 px-4 py-2 text-sm font-medium text-ivory-50 transition hover:bg-cocoa-700"
          >
            Nueva solicitud
          </Link>
        )}
      </header>

      {requests.length === 0 ? (
        <p className="mt-10 rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-8 text-center text-cocoa-600">
          Aún no hay solicitudes.
        </p>
      ) : (
        <ul className="mt-8 flex flex-col gap-3">
          {requests.map((r) => (
            <li key={r.id}>
              <Link
                href={`/requests/${r.id}`}
                className="block rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-5 shadow-[var(--shadow-card)] transition hover:border-latte-300"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={r.status} />
                  <PriorityBadge priority={r.priority} />
                </div>
                <h2 className="mt-2 text-lg font-semibold">{r.title}</h2>
                <p className="mt-1 text-sm text-cocoa-600">
                  {r.customerName} · {formatDateTime(r.createdAt)}
                  {r.assignedAgentName ? ` · Agente: ${r.assignedAgentName}` : " · Sin asignar"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}