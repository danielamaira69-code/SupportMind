import type { AiAnalysisData } from "@/domain/entities/ai-analysis";

// El texto que la IA debe analizar.
export interface AnalysisSource {
  id: string;
  title: string;
  description: string;
}

// Nombres válidos de categorías y departamentos: se le dan a la IA para
// que elija entre ellos en vez de inventar.
export interface AnalysisCatalog {
  categories: string[];
  departments: string[];
}

export interface NewAiAnalysis extends AiAnalysisData {
  provider: string;
  model: string;
  latencyMs: number;
  fallbackUsed: boolean;
  rawResponse: string;
}

export interface AnalysisRepository {
  // "Reclama" la solicitud de forma atómica (PENDING/FAILED -> PROCESSING).
  // Devuelve null si ya la tomó otro trabajador o no existe: así un trabajo
  // duplicado no se procesa dos veces.
  claim(requestId: string): Promise<AnalysisSource | null>;
  getCatalog(): Promise<AnalysisCatalog>;
  // Guarda el análisis, marca DONE y aplica categoría y departamento a la solicitud.
  saveResult(requestId: string, result: NewAiAnalysis): Promise<void>;
  markFailed(requestId: string): Promise<void>;
  // Barrido: devuelve los ids de solicitudes sin analizar desde hace tiempo.
  requeueStale(olderThan: Date): Promise<string[]>;
  // Reintento manual: vuelve a PENDING si estaba FAILED o DONE.
  resetForRetry(requestId: string): Promise<boolean>;
}
