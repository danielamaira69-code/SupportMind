import type { GenerateAnalysis } from "@/application/ai/ai-orchestrator";
import { buildAnalysisPrompt } from "@/application/ai/analysis-prompt";
import { AiUnavailableError } from "@/domain/errors/app-error";
import type { AnalysisRepository } from "@/domain/ports/analysis-repository";

export type AnalyzeOutcome =
  | { outcome: "done"; provider: string; fallbackUsed: boolean; latencyMs: number }
  | { outcome: "skipped" }
  | { outcome: "failed"; details: string[] };

export function makeAnalyzeRequest(deps: {
  analysis: AnalysisRepository;
  generate: GenerateAnalysis;
}) {
  return async (requestId: string): Promise<AnalyzeOutcome> => {
    const source = await deps.analysis.claim(requestId);
    if (!source) return { outcome: "skipped" };

    try {
      const catalog = await deps.analysis.getCatalog();
      const prompt = buildAnalysisPrompt({
        title: source.title,
        description: source.description,
        attachmentExcerpt: source.attachmentExcerpt,
        catalog,
      });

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
      await deps.analysis.markFailed(requestId);
      if (error instanceof AiUnavailableError) {
        return { outcome: "failed", details: error.details };
      }
      throw error;
    }
  };
}