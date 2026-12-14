import type { GenerateAnalysis } from "@/application/ai/ai-orchestrator";
import { buildAnalysisPrompt } from "@/application/ai/analysis-prompt";
import { AiUnavailableError } from "@/domain/errors/app-error";
import type { AnalysisRepository } from "@/domain/ports/analysis-repository";

export type AnalyzeOutcome =
  | { outcome: "done"; provider: string; fallbackUsed: boolean; latencyMs: number }
  | { outcome: "skipped" } // otro trabajador ya la tomó, o ya no existe
  | { outcome: "failed"; details: string[] };

// Este caso de uso NO recibe actor: lo ejecuta el worker (proceso del
// sistema), nunca una petición de usuario. Por eso solo se llama desde
// src/worker y no está expuesto a ninguna Server Action.
export function makeAnalyzeRequest(deps: {
  analysis: AnalysisRepository;
  generate: GenerateAnalysis;
}) {
  return async (requestId: string): Promise<AnalyzeOutcome> => {
    // 1) Reclamar: si otro trabajador ya la tomó, no hacemos nada.
    const source = await deps.analysis.claim(requestId);
    if (!source) return { outcome: "skipped" };

    try {
      // 2) Preparar el prompt (con datos personales enmascarados).
      const catalog = await deps.analysis.getCatalog();
      const prompt = buildAnalysisPrompt({
        title: source.title,
        description: source.description,
        catalog,
      });

      // 3) Pedir el análisis (con respaldo y validación) y guardarlo.
      const result = await deps.generate(prompt);
      await deps.analysis.saveResult(requestId, {
        ...result.analysis,
        provider: result.provider,
        model: result.model,
        latencyMs: result.latencyMs,
        fallbackUsed: result.fallbackUsed,
        rawResponse: result.rawText,
      });
      return {
        outcome: "done",
        provider: result.provider,
        fallbackUsed: result.fallbackUsed,
        latencyMs: result.latencyMs,
      };
    } catch (error) {
      // Pase lo que pase, la solicitud no se queda "en proceso" para siempre.
      await deps.analysis.markFailed(requestId);
      // Fallo esperado (la IA no respondió): se informa sin relanzar, y el
      // agente puede reintentar desde la pantalla.
      if (error instanceof AiUnavailableError) {
        return { outcome: "failed", details: error.details };
      }
      // Fallo inesperado (base de datos, bug): se relanza para que la cola
      // reintente el trabajo y no se oculte el problema.
      throw error;
    }
  };
}
