// Lo que se le pide a un modelo: instrucciones fijas + el texto a analizar.
export interface AiPrompt {
  system: string;
  user: string;
}

// Lo que devuelve: texto crudo. Quien lo usa lo valida; un proveedor es
// solo transporte y no decide si la respuesta sirve.
export interface AiRawResponse {
  text: string;
  model: string;
}

// Puerto: cualquier proveedor (Gemini, Groq...) implementa esto.
// "signal" permite cancelar la petición cuando se agota el tiempo.
export interface AiProvider {
  readonly name: string;
  generate(prompt: AiPrompt, signal: AbortSignal): Promise<AiRawResponse>;
}
