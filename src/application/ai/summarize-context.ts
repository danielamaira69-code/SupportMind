import type { AiPrompt, AiProvider } from "@/domain/ports/ai-provider";
import { runAiJson } from "./run-ai-json";
import { aiSummarySchema } from "./summary-schema";

export interface GeneratedContextSummary {
  summary: string;
  keyPoints: string[];
  provider: string;
  model: string;
  latencyMs: number;
  fallbackUsed: boolean;
}

export type SummarizeContext = (prompt: AiPrompt) => Promise<GeneratedContextSummary>;

export function makeAiContextSummarizer(deps: {
  providers: AiProvider[];
  timeoutMs: number;
}): SummarizeContext {
  return async (prompt) => {
    const result = await runAiJson(deps, prompt, aiSummarySchema);
    return {
      summary: result.data.summary,
      keyPoints: result.data.keyPoints,
      provider: result.provider,
      model: result.model,
      latencyMs: result.latencyMs,
      fallbackUsed: result.fallbackUsed,
    };
  };
}
