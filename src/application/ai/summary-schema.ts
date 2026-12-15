import { z } from "zod";

// Resumen interno del contexto para que el personal entienda el caso rápido.
export const aiSummarySchema = z.object({
  summary: z.string().trim().min(10).max(1200),
  keyPoints: z.array(z.string().trim().min(2).max(240)).min(1).max(5),
});

export type AiSummaryOutput = z.infer<typeof aiSummarySchema>;
