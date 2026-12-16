import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, Cpu, FileEdit, RotateCcw, Sparkles } from "lucide-react";
import type { AiStatus, Sentiment } from "@/domain/enums/ai";
import { ForbiddenError } from "@/domain/errors/app-error";
import { container } from "@/infrastructure/container";
import { PriorityBadge } from "@/presentation/components/features/requests/request-badges";
import { formatDateTime } from "@/presentation/format";
import { requireActor } from "../current-actor";
import { retryFromIntelligenceAction } from "./actions";

const AI_STATUS_LABEL: Record<AiStatus, string> = {
  PENDING: "Pendiente",
  PROCESSING: "Procesando",
  DONE: "Completado",
  FAILED: "Fallido",
};

const SENTIMENT_LABEL: Record<Sentiment, string> = {
  POSITIVE: "Positivo",
  NEUTRAL: "Neutral",
  NEGATIVE: "Negativo",
};

const CARD =
  "rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-5 shadow-[var(--shadow-card)]";

export default async function IntelligenceCenterPage() {
  const actor = await requireActor();

  let overview;
  try {
    overview = await container.getIntelligenceOverview(actor);
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }

  const { configuredProviders, queue, metrics, attentionQueue, pendingDrafts, recentAnalyses } =
    overview;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-cocoa-950">
            <Sparkles size={22} className="text-latte-500" aria-hidden="true" />
            Centro de inteligencia
          </h1>
          <p className="mt-1 text-sm text-cocoa-600">
            Supervisión del motor de IA, cola de análisis y borradores pendientes de revisión.
          </p>
        </div>

        <div className="rounded-lg border border-beige-200 bg-white px-4 py-2 text-xs text-cocoa-700">
          <span className="font-medium text-cocoa-900">Proveedores activos: </span>
          {configuredProviders.length > 0
            ? configuredProviders.join(" -> ")
            : "Ninguno configurado"}
        </div>
      </header>

      {/* Indicadores principales */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Métricas de IA">
        <div className={CARD}>
          <p className="text-xs font-medium uppercase tracking-wide text-cocoa-500">
            Cola de análisis
          </p>
          <p className="mt-2 text-2xl font-semibold text-cocoa-950">
            {queue.pending + queue.processing} activos
          </p>
          <p className="mt-1 text-xs text-cocoa-600">
            {queue.pending} pendientes · {queue.processing} en proceso · {queue.failed} fallidos
          </p>
        </div>

        <div className={CARD}>
          <p className="text-xs font-medium uppercase tracking-wide text-cocoa-500">
            Análisis completados
          </p>
          <p className="mt-2 text-2xl font-semibold text-cocoa-950">{metrics.totalAnalyses}</p>
          <p className="mt-1 text-xs text-cocoa-600">
            {metrics.fallbackCount} ejecutados con proveedor de respaldo
          </p>
        </div>

        <div className={CARD}>
          <p className="text-xs font-medium uppercase tracking-wide text-cocoa-500">
            Latencia promedio
          </p>
          <p className="mt-2 text-2xl font-semibold text-cocoa-950">
            {metrics.averageLatencyMs !== null ? `${metrics.averageLatencyMs} ms` : "Sin datos"}
          </p>
          <p className="mt-1 text-xs text-cocoa-600">Tiempo medio de clasificación automática</p>
        </div>

        <div className={CARD}>
          <p className="text-xs font-medium uppercase tracking-wide text-cocoa-500">
            Borradores de respuesta
          </p>
          <p className="mt-2 text-2xl font-semibold text-cocoa-950">
            {metrics.pendingDrafts} pendientes
          </p>
          <p className="mt-1 text-xs text-cocoa-600">
            {metrics.publishedDrafts} aprobados y publicados
          </p>
        </div>
      </section>

      {/* Cola de atención e incidencias + Borradores pendientes */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className={CARD} aria-labelledby="attention-heading">
          <h2 id="attention-heading" className="flex items-center gap-2 text-lg font-semibold text-cocoa-950">
            <AlertTriangle size={18} className="text-latte-500" aria-hidden="true" />
            Cola e incidencias de análisis ({attentionQueue.length})
          </h2>

          {attentionQueue.length === 0 ? (
            <p className="mt-4 text-sm text-cocoa-600">
              No hay solicitudes pendientes ni análisis fallidos en este momento.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-beige-200">
              {attentionQueue.map((item) => (
                <li key={item.requestId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/requests/${item.requestId}`}
                      className="block truncate text-sm font-medium text-cocoa-900 underline hover:text-latte-600"
                    >
                      {item.title}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-cocoa-600">
                      <span className="rounded bg-beige-100 px-2 py-0.5 font-medium text-cocoa-800">
                        {AI_STATUS_LABEL[item.aiStatus]}
                      </span>
                      <PriorityBadge priority={item.priority} />
                      <span>Actualizado: {formatDateTime(item.updatedAt)}</span>
                    </div>
                  </div>

                  {item.aiStatus === "FAILED" && (
                    <form action={retryFromIntelligenceAction.bind(null, item.requestId)}>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-md border border-beige-300 bg-white px-3 py-1.5 text-xs font-medium text-cocoa-800 hover:border-latte-400"
                      >
                        <RotateCcw size={13} aria-hidden="true" />
                        Reintentar
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={CARD} aria-labelledby="drafts-heading">
          <h2 id="drafts-heading" className="flex items-center gap-2 text-lg font-semibold text-cocoa-950">
            <FileEdit size={18} className="text-latte-500" aria-hidden="true" />
            Borradores pendientes de aprobación ({pendingDrafts.length})
          </h2>

          {pendingDrafts.length === 0 ? (
            <p className="mt-4 text-sm text-cocoa-600">
              No hay borradores de respuesta sin publicar.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-beige-200">
              {pendingDrafts.map((draft) => (
                <li key={draft.draftId} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/requests/${draft.requestId}`}
                      className="truncate text-sm font-medium text-cocoa-900 underline hover:text-latte-600"
                    >
                      {draft.requestTitle}
                    </Link>
                    <span className="shrink-0 text-xs text-cocoa-500">
                      {formatDateTime(draft.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-cocoa-600">
                    Por {draft.creatorName} · proveedor {draft.provider}
                  </p>
                  <p className="mt-1.5 rounded bg-white p-2 text-xs text-cocoa-800">
                    {draft.preview}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Últimos análisis completados */}
      <section className={`mt-8 ${CARD}`} aria-labelledby="recent-analyses-heading">
        <h2 id="recent-analyses-heading" className="flex items-center gap-2 text-lg font-semibold text-cocoa-950">
          <Cpu size={18} className="text-latte-500" aria-hidden="true" />
          Últimos análisis completados
        </h2>

        {recentAnalyses.length === 0 ? (
          <p className="mt-4 text-sm text-cocoa-600">
            Aún no hay análisis registrados. Inicia el worker con <code>npm run worker</code> para procesar solicitudes.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-beige-200 text-xs uppercase text-cocoa-500">
                  <th className="py-2 pr-4">Solicitud</th>
                  <th className="py-2 pr-4">Clasificación</th>
                  <th className="py-2 pr-4">Prioridad / Sentimiento</th>
                  <th className="py-2 pr-4">Motor</th>
                  <th className="py-2">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-200">
                {recentAnalyses.map((item) => (
                  <tr key={item.id} className="align-top">
                    <td className="py-3 pr-4">
                      <Link
                        href={`/requests/${item.requestId}`}
                        className="font-medium text-cocoa-900 underline hover:text-latte-600"
                      >
                        {item.requestTitle}
                      </Link>
                      <p className="mt-1 line-clamp-2 max-w-md text-xs text-cocoa-600">
                        {item.summary}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-cocoa-800">
                      <p className="font-medium">{item.category}</p>
                      <p className="text-cocoa-600">{item.department}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      <PriorityBadge priority={item.priority} />
                      <p className="mt-1 text-cocoa-600">{SENTIMENT_LABEL[item.sentiment]}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-cocoa-700">
                      <p className="font-medium">
                        {item.provider} ({item.latencyMs} ms)
                      </p>
                      <p className="text-cocoa-500">
                        {item.model}
                        {item.fallbackUsed ? " · respaldo" : ""}
                      </p>
                    </td>
                    <td className="py-3 text-xs text-cocoa-600">
                      {formatDateTime(item.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
