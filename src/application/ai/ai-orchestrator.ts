import { AiUnavailableError } from "@/domain/errors/app-error";
import type { AiPrompt, AiProvider } from "@/domain/ports/ai-provider";
import { extractJsonObject } from "./extract-json";
import { aiAnalysisSchema, type AiAnalysisOutput } from "./analysis-schema";

export interface GeneratedAnalysis {
  analysis: AiAnalysisOutput;
  provider: string;
  model: string;
  latencyMs: number;
  fallbackUsed: boolean; // true si respondió un proveedor que no es el principal
  rawText: string;
}

export type GenerateAnalysis = (prompt: AiPrompt) => Promise<GeneratedAnalysis>;

const MAX_RAW_LENGTH = 8000; // lo que se guarda para auditoría
const MAX_DETAIL_LENGTH = 300;

function describe(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.slice(0, MAX_DETAIL_LENGTH);
}

// Prueba los proveedores EN ORDEN (el primero es el principal). Cualquiera de
// estos fallos pasa al siguiente: tiempo agotado, 429, 5xx, error de red o una
// respuesta que no cumple el esquema. Si todos fallan, lanza un error controlado.
export function makeAiOrchestrator(deps: {
  providers: AiProvider[];
  timeoutMs: number;
}): GenerateAnalysis {
  return async (prompt) => {
    if (deps.providers.length === 0) {
      throw new AiUnavailableError(["No hay ningún proveedor de IA configurado"]);
    }

    const failures: string[] = [];

    for (const [index, provider] of deps.providers.entries()) {
      const startedAt = Date.now();
      try {
        // AbortSignal.timeout cancela la petición si pasa demasiado tiempo.
const controller = new AbortController();

let timeoutId: ReturnType<typeof setTimeout> | undefined;

try {
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(new Error(`Timeout: ${provider.name} superó ${deps.timeoutMs} ms`));
    }, deps.timeoutMs);
  });

  const raw = await Promise.race([
    provider.generate(prompt, controller.signal),
    timeout,
  ]);

  const analysis = aiAnalysisSchema.parse(extractJsonObject(raw.text));

  return {
    analysis,
    provider: provider.name,
    model: raw.model,
    latencyMs: Date.now() - startedAt,
    fallbackUsed: index > 0,
    rawText: raw.text.slice(0, MAX_RAW_LENGTH),
  };
} finally {
  if (timeoutId) clearTimeout(timeoutId);
}

      } catch (error) {
        failures.push(`${provider.name}: ${describe(error)}`);
      }
    }

    throw new AiUnavailableError(failures);
  };
}
