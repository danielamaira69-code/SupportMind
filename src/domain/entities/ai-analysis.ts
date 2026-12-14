import type { AiStatus, Sentiment } from "@/domain/enums/ai";
import type { Priority } from "@/domain/enums/request";

// El resultado del análisis tal como lo valida el sistema.
export interface AiAnalysisData {
  category: string;
  intent: string;
  sentiment: Sentiment;
  priority: Priority; // sugerida: el agente decide si la aplica
  department: string;
  keywords: string[];
  summary: string;
  recommendation: string;
}

// Lo que se muestra al personal: el análisis más su procedencia.
export interface AiAnalysisView extends AiAnalysisData {
  provider: string;
  model: string;
  latencyMs: number;
  fallbackUsed: boolean;
  createdAt: Date;
}

// Estado de la IA para una solicitud. Es null cuando el actor no debe
// verlo (los clientes no ven el análisis interno).
export interface AiInfo {
  status: AiStatus;
  analysis: AiAnalysisView | null;
}
