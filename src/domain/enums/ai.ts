export const SENTIMENTS = ["POSITIVE", "NEUTRAL", "NEGATIVE"] as const;
export type Sentiment = (typeof SENTIMENTS)[number];

// Estado del análisis de IA de una solicitud:
// PENDING (en cola) -> PROCESSING (la IA trabaja) -> DONE o FAILED.
export type AiStatus = "PENDING" | "PROCESSING" | "DONE" | "FAILED";
