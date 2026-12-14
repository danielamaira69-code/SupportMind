import type { AiPrompt, AiProvider, AiRawResponse } from "@/domain/ports/ai-provider";

// Forma mínima de la respuesta de Gemini que usamos.
interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

// Proveedor principal. Usa la API REST de Gemini con fetch (sin SDK):
//  - la clave viaja en la cabecera x-goog-api-key, nunca en la URL;
//  - las instrucciones y el texto van juntos en un solo mensaje, porque así
//    no dependemos de un campo "system" cuyo nombre pueda cambiar entre versiones;
//  - NO se pide un esquema JSON a la API: el prompt exige JSON y lo validamos
//    nosotros con Zod. Funciona igual aunque cambie ese detalle de la API.
export class GeminiProvider implements AiProvider {
  readonly name = "gemini";
  private readonly apiKey: string;
  private readonly model: string;

  constructor(apiKey: string, model: string) {
    this.apiKey = apiKey;
    this.model = model;
  }

  async generate(prompt: AiPrompt, signal: AbortSignal): Promise<AiRawResponse> {
    const response = await fetch(`${BASE_URL}/${encodeURIComponent(this.model)}:generateContent`, {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": this.apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${prompt.system}\n\n${prompt.user}` }] }],
      }),
    });

    if (!response.ok) {
      // Solo el código y un trozo del mensaje; nunca la clave.
      const body = (await response.text()).slice(0, 200);
      throw new Error(`HTTP ${response.status} ${body}`);
    }

    const data = (await response.json()) as GeminiResponse;
    const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");
    if (!text.trim()) throw new Error("Respuesta vacía");

    return { text, model: this.model };
  }
}
