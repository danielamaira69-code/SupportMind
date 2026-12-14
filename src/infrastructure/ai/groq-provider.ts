import type { AiPrompt, AiProvider, AiRawResponse } from "@/domain/ports/ai-provider";

interface GroqResponse {
  choices?: { message?: { content?: string | null } }[];
}

const URL = "https://api.groq.com/openai/v1/chat/completions";

// Proveedor de respaldo (capa gratuita de Groq). Su API es compatible con
// la de OpenAI. Se usa el modo "json_object", que garantiza JSON válido;
// la forma exacta de los campos la sigue validando Zod.
// (Groq es un servicio distinto de Grok/xAI.)
export class GroqProvider implements AiProvider {
  readonly name = "groq";
  private readonly apiKey: string;
  private readonly model: string;

  constructor(apiKey: string, model: string) {
    this.apiKey = apiKey;
    this.model = model;
  }

  async generate(prompt: AiPrompt, signal: AbortSignal): Promise<AiRawResponse> {
    const response = await fetch(URL, {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: "system", content: prompt.system },
          { role: "user", content: prompt.user },
        ],
        response_format: { type: "json_object" },
        temperature: 0.2,
      }),
    });

    if (!response.ok) {
      const body = (await response.text()).slice(0, 200);
      throw new Error(`HTTP ${response.status} ${body}`);
    }

    const data = (await response.json()) as GroqResponse;
    const text = data.choices?.[0]?.message?.content ?? "";
    if (!text.trim()) throw new Error("Respuesta vacía");

    return { text, model: this.model };
  }
}
