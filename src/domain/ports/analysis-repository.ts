import type { AiAnalysisData } from "@/domain/entities/ai-analysis";

export interface AnalysisSource {
  id: string;
  title: string;
  description: string;
  attachmentExcerpt?: string | null;
}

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
  claim(requestId: string): Promise<AnalysisSource | null>;
  getCatalog(): Promise<AnalysisCatalog>;
  saveResult(requestId: string, result: NewAiAnalysis): Promise<void>;
  markFailed(requestId: string): Promise<void>;
  requeueStale(olderThan: Date): Promise<string[]>;
  resetForRetry(requestId: string): Promise<boolean>;
}