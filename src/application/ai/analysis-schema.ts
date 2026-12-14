import { z } from "zod";
import { SENTIMENTS } from "@/domain/enums/ai";
import { PRIORITIES } from "@/domain/enums/request";

// ÚNICA fuente de verdad de lo que la IA debe devolver. El prompt describe
// estos mismos campos, y todo lo que llega del modelo pasa por aquí antes
// de usarse: la salida de una IA es entrada no confiable.

// Texto con límite: protege la base de respuestas absurdamente largas.
const text = (max: number) => z.string().trim().min(1).max(max);

// Los modelos a veces responden "negative" en minúsculas: se normaliza a
// mayúsculas antes de comprobar que sea un valor permitido.
const upperEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .string()
    .transform((value) => value.trim().toUpperCase())
    .pipe(z.enum(values));

export const aiAnalysisSchema = z.object({
  category: text(80),
  intent: text(300),
  sentiment: upperEnum(SENTIMENTS),
  priority: upperEnum(PRIORITIES),
  department: text(80),
  keywords: z.array(text(60)).max(10),
  summary: text(1000),
  recommendation: text(1500),
});

export type AiAnalysisOutput = z.infer<typeof aiAnalysisSchema>;
