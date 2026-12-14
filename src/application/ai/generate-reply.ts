import { AiUnavailableError } from "@/domain/errors/app-error";
import type { AiPrompt, AiProvider } from "@/domain/ports/ai-provider";
import { extractJsonObject } from "./extract-json";
import { aiReplySchema } from "./reply-schema";

export interface GeneratedReply {
  draft: string;
  provider: string;
  model: string;
  latencyMs: number;
  fallbackUsed: boolean;
}

export type GenerateReply = (prompt: AiPrompt) => Promise<GeneratedReply>;

const MAX_ERROR_LENGTH = 300;

function describe(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.slice(0, MAX_ERROR_LENGTH);
}

// Generación bajo demanda: usa los mismos proveedores y el mismo orden
// configurado para el análisis, con timeout, respaldo y validación Zod.
export function makeAiReplyGenerator(deps: {
  providers: AiProvider[];
  timeoutMs: number;
}): GenerateReply {
  return async (prompt) => {
    if (deps.providers.length === 0) {
      throw new AiUnavailableError(["No hay ningún proveedor de IA configurado"]);
    }

    const failures: string[] = [];

    for (const [index, provider] of deps.providers.entries()) {
      const startedAt = Date.now();
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      const controller = new AbortController();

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
        const output = aiReplySchema.parse(extractJsonObject(raw.text));

        return {
          draft: output.draft,
          provider: provider.name,
          model: raw.model,
          latencyMs: Date.now() - startedAt,
          fallbackUsed: index > 0,
        };
      } catch (error) {
        failures.push(`${provider.name}: ${describe(error)}`);
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    }

    throw new AiUnavailableError(failures);
  };
}
