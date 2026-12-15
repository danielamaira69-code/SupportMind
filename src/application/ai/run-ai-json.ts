import type { z } from "zod";
import { AiUnavailableError } from "@/domain/errors/app-error";
import type { AiPrompt, AiProvider } from "@/domain/ports/ai-provider";
import { extractJsonObject } from "./extract-json";

export interface AiJsonResult<T> {
  data: T;
  provider: string;
  model: string;
  latencyMs: number;
  fallbackUsed: boolean; // true si respondió un proveedor que no es el principal
  rawText: string;
}

const MAX_DETAIL_LENGTH = 300;
const MAX_RAW_LENGTH = 8000;

function describe(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.slice(0, MAX_DETAIL_LENGTH);
}

// Ejecuta los proveedores en orden con timeout, respaldo automático y validación Zod.
// Centraliza la lógica para análisis, generación de borradores y resumen de contexto.
export async function runAiJson<T>(
  deps: { providers: AiProvider[]; timeoutMs: number },
  prompt: AiPrompt,
  schema: z.ZodType<T>,
): Promise<AiJsonResult<T>> {
  if (deps.providers.length === 0) {
    throw new AiUnavailableError(["No hay ningún proveedor de IA configurado"]);
  }

  const failures: string[] = [];

  for (const [index, provider] of deps.providers.entries()) {
    const startedAt = Date.now();
    const controller = new AbortController();
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    try {
      const timeout = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          controller.abort();
          reject(new Error(`Timeout: ${provider.name} superó ${deps.timeoutMs} ms`));
        }, deps.timeoutMs);
      });

      const raw = await Promise.race([provider.generate(prompt, controller.signal), timeout]);
      const data = schema.parse(extractJsonObject(raw.text));

      return {
        data,
        provider: provider.name,
        model: raw.model,
        latencyMs: Date.now() - startedAt,
        fallbackUsed: index > 0,
        rawText: raw.text.slice(0, MAX_RAW_LENGTH),
      };
    } catch (error) {
      failures.push(`${provider.name}: ${describe(error)}`);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  throw new AiUnavailableError(failures);
}
