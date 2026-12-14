import { z } from "zod";

// La respuesta generada es texto no confiable: siempre se valida antes de mostrarla.
export const aiReplySchema = z.object({
  draft: z.string().trim().min(10).max(2000),
});

export type AiReplyOutput = z.infer<typeof aiReplySchema>;
