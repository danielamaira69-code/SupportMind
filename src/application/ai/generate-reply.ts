import type { AiPrompt, AiProvider } from "@/domain/ports/ai-provider";
import { aiReplySchema } from "./reply-schema";
import { runAiJson } from "./run-ai-json";

export interface GeneratedReply {
  draft: string;
  provider: string;
  model: string;
  latencyMs: number;
  fallbackUsed: boolean;
}

export type GenerateReply = (prompt: AiPrompt) => Promise<GeneratedReply>;

// Generación bajo demanda: usa los mismos proveedores y el mismo orden
// configurado para el análisis, con timeout, respaldo y validación Zod.
export function makeAiReplyGenerator(deps: {
  providers: AiProvider[];
  timeoutMs: number;
}): GenerateReply {
  return async (prompt) => {
    const result = await runAiJson(deps, prompt, aiReplySchema);
    return {
      draft: result.data.draft,
      provider: result.provider,
      model: result.model,
      latencyMs: result.latencyMs,
      fallbackUsed: result.fallbackUsed,
    };
  };
}
