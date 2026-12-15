// Modos soportados por el asistente de respuestas.
// "suggest" parte del historial de la solicitud; los demás transforman
// o ajustan un borrador en curso (o generan uno directamente con ese enfoque).
export const REPLY_MODES = ["suggest", "formal", "friendly", "shorter", "improve"] as const;

export type ReplyMode = (typeof REPLY_MODES)[number];
