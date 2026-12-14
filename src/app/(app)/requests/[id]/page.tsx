import Link from "next/link";
import { notFound } from "next/navigation";
import type { RequestDetail } from "@/domain/entities/request";
import { NotFoundError } from "@/domain/errors/app-error";
import { container } from "@/infrastructure/container";
import {
  HISTORY_LABELS,
  PriorityBadge,
  StatusBadge,
  historyDetail,
} from "@/presentation/components/features/requests/request-badges";
import { formatDateTime } from "@/presentation/format";
import { requireActor } from "../../current-actor";
import { ManagePanel } from "./manage-panel";
import { CommentBox } from "./comment-box";
import { AiPanel } from "./ai-panel";
import { EditPanel } from "./edit-panel";
import { SatisfactionBox } from "./satisfaction-box";
export const instant = false;

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // En Next.js 16, params es una promesa.
  const { id } = await params;
  const actor = await requireActor();

  let request: RequestDetail;
  try {
    request = await container.getRequest(actor, id);
  } catch (error) {
    // No existe o no tienes permiso: misma respuesta (404).
    if (error instanceof NotFoundError) notFound();
    throw error;
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Link href="/requests" className="text-sm text-latte-500 underline">
        ← Volver a solicitudes
      </Link>

      {/* ── Encabezado: título, estado y prioridad ── */}
      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={request.status} />
          <PriorityBadge priority={request.priority} />
        </div>
        <h1 className="mt-2 text-3xl font-semibold">{request.title}</h1>
      </header>

      {/* ── Datos generales ── */}
      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-5 text-sm shadow-[var(--shadow-card)]">
        <div>
          <dt className="text-cocoa-600">Cliente</dt>
          <dd className="font-medium">{request.customerName}</dd>
        </div>
        <div>
          <dt className="text-cocoa-600">Agente</dt>
          <dd className="font-medium">{request.assignedAgentName ?? "Sin asignar"}</dd>
        </div>
        <div>
          <dt className="text-cocoa-600">Categoría</dt>
          <dd className="font-medium">{request.categoryName ?? "Pendiente de clasificar"}</dd>
        </div>
        <div>
          <dt className="text-cocoa-600">Creada</dt>
          <dd className="font-medium">{formatDateTime(request.createdAt)}</dd>
        </div>
      </dl>

      <ManagePanel actor={actor} request={request} />

      <AiPanel request={request} />

      {/* ── Descripción ── */}
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Descripción</h2>
        <p className="mt-2 whitespace-pre-wrap text-cocoa-800">{request.description}</p>
      </section>

      <EditPanel actor={actor} request={request} />
      <SatisfactionBox actor={actor} request={request} />

      {/* ── Comentarios ── */}
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Comentarios</h2>
        {request.comments.length === 0 ? (
          <p className="mt-2 text-sm text-cocoa-600">Aún no hay comentarios.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {request.comments.map((c) => (
              <li key={c.id} className="rounded-lg border border-beige-200 bg-ivory-50 p-4">
                <p className="text-sm text-cocoa-600">
                  {c.authorName} · {formatDateTime(c.createdAt)}
                  {c.visibility === "INTERNAL" && (
                    <span className="ml-2 rounded-full bg-warning/15 px-2 py-0.5 text-xs text-warning">
                      Interno
                    </span>
                  )}
                </p>
                <p className="mt-1 whitespace-pre-wrap">{c.content}</p>
              </li>
            ))}
          </ul>
        )}
        <CommentBox actor={actor} requestId={request.id} />
      </section>

      {/* ── Historial de cambios ── */}
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Historial</h2>
        <ul className="mt-3 flex flex-col gap-2 text-sm">
          {request.history.map((h) => (
            <li key={h.id} className="text-cocoa-700">
              <strong>{HISTORY_LABELS[h.action]}</strong>
              {historyDetail(h)}
              {" · "}
              {h.actorName} · {formatDateTime(h.createdAt)}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}