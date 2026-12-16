import { Loader2, Sparkles } from "lucide-react";
import type { AiInfo } from "@/domain/entities/ai-analysis";
import type { Sentiment } from "@/domain/enums/ai";
import { AiStatusPoller } from "./ai-status-poller";
import { PriorityBadge } from "./request-badges";

const SENTIMENT_LABELS: Record<Sentiment, string> = {
  POSITIVE: "Positivo",
  NEUTRAL: "Neutral",
  NEGATIVE: "Negativo",
};

type Props = {
  ai: AiInfo;
  // Server Action ya enlazada con el id de la solicitud.
  retryAction: () => Promise<void>;
};

const CARD =
  "mt-8 rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-5 shadow-[var(--shadow-card)]";

export function AiAnalysisCard({ ai, retryAction }: Props) {
  const working = ai.status === "PENDING" || ai.status === "PROCESSING";
  const analysis = ai.analysis;

  return (
    <section className={CARD} aria-labelledby="ai-heading">
      <AiStatusPoller active={working} />

      <h2 id="ai-heading" className="flex items-center gap-2 text-xl font-semibold">
        <Sparkles size={20} aria-hidden="true" className="text-latte-500" />
        Análisis de IA
      </h2>

      {working && (
        <p role="status" className="mt-3 flex items-center gap-2 text-sm text-cocoa-600">
          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          Analizando la solicitud… esto tarda unos segundos.
        </p>
      )}

      {ai.status === "FAILED" && (
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <p role="status" className="text-sm text-danger">
            No se pudo obtener el análisis. Puedes reintentarlo.
          </p>
          <form action={retryAction}>
            <button
              type="submit"
              className="rounded-lg border border-beige-300 bg-white px-4 py-2 text-sm font-medium text-cocoa-800 transition hover:border-latte-300"
            >
              Reintentar análisis
            </button>
          </form>
        </div>
      )}

      {ai.status === "DONE" && !analysis && (
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <p role="status" className="text-sm text-cocoa-600">
            El análisis terminó sin datos estructurados. Puedes ejecutarlo de nuevo.
          </p>
          <form action={retryAction}>
            <button
              type="submit"
              className="rounded-lg border border-beige-300 bg-white px-4 py-2 text-sm font-medium text-cocoa-800 transition hover:border-latte-300"
            >
              Volver a analizar
            </button>
          </form>
        </div>
      )}

      {ai.status === "DONE" && analysis && (
        <>
          <p className="mt-3 text-sm text-cocoa-600">
            Sugerencia automática: un agente debe revisarla antes de actuar.
          </p>

          <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-cocoa-600">Categoría sugerida</dt>
              <dd className="font-medium text-cocoa-900">{analysis.category}</dd>
            </div>
            <div>
              <dt className="text-cocoa-600">Departamento sugerido</dt>
              <dd className="font-medium text-cocoa-900">{analysis.department}</dd>
            </div>
            <div>
              <dt className="text-cocoa-600">Prioridad sugerida</dt>
              <dd className="mt-1">
                <PriorityBadge priority={analysis.priority} />
              </dd>
            </div>
            <div>
              <dt className="text-cocoa-600">Sentimiento</dt>
              <dd className="font-medium text-cocoa-900">
                {SENTIMENT_LABELS[analysis.sentiment] ?? analysis.sentiment}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-cocoa-600">Intención</dt>
              <dd className="text-cocoa-900">{analysis.intent}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-cocoa-600">Resumen</dt>
              <dd className="text-cocoa-900">{analysis.summary}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-cocoa-600">Recomendación para el agente</dt>
              <dd className="text-cocoa-900">{analysis.recommendation}</dd>
            </div>
          </dl>

          {analysis.keywords.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Palabras clave">
              {analysis.keywords.map((keyword) => (
                <li
                  key={keyword}
                  className="rounded-full bg-beige-100 px-3 py-1 text-xs text-cocoa-800"
                >
                  {keyword}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-cocoa-600">
            <span>
              Generado con {analysis.provider} ({analysis.model}) en {analysis.latencyMs} ms
              {analysis.fallbackUsed ? " · se usó el proveedor de respaldo" : ""}
            </span>
            <form action={retryAction}>
              <button type="submit" className="underline hover:text-cocoa-800">
                Volver a analizar
              </button>
            </form>
          </div>
        </>
      )}
    </section>
  );
}