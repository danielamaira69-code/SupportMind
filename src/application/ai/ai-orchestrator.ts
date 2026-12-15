import type { AiPrompt, AiProvider } from "@/domain/ports/ai-provider";
import { aiAnalysisSchema, type AiAnalysisOutput } from "./analysis-schema";
import { runAiJson } from "./run-ai-json";

export interface GeneratedAnalysis {
  analysis: AiAnalysisOutput;
  provider: string;
  model: string;
  latencyMs: number;
  fallbackUsed: boolean; // true si respondió un proveedor que no es el principal
  rawText: string;
}

export type GenerateAnalysis = (prompt: AiPrompt) => Promise<GeneratedAnalysis>;

// Prueba los proveedores EN ORDEN (el primero es el principal). Cualquiera de
// estos fallos pasa al siguiente: tiempo agotado, 429, 5xx, error de red o una
// respuesta que no cumple el esquema. Si todos fallan, lanza un error controlado.
export function makeAiOrchestrator(deps: {
  providers: AiProvider[];
  timeoutMs: number;
}): GenerateAnalysis {
  return async (prompt) => {
    const result = await runAiJson(deps, prompt, aiAnalysisSchema);
    return {
      analysis: result.data,
      provider: result.provider,
      model: result.model,
      latencyMs: result.latencyMs,
      fallbackUsed: result.fallbackUsed,
      rawText: result.rawText,
    };
  };
}
