import type { AiStatus, Sentiment } from "@/domain/enums/ai";
import type { Priority } from "@/domain/enums/request";

export type AiQueueCounts = {
  pending: number;
  processing: number;
  done: number;
  failed: number;
};

export type AiPerformanceMetrics = {
  totalAnalyses: number;
  averageLatencyMs: number | null;
  fallbackCount: number;
  pendingDrafts: number;
  publishedDrafts: number;
};

export type AttentionQueueItem = {
  requestId: string;
  title: string;
  aiStatus: AiStatus;
  priority: Priority;
  updatedAt: Date;
};

export type PendingDraftItem = {
  draftId: string;
  requestId: string;
  requestTitle: string;
  creatorName: string;
  provider: string;
  createdAt: Date;
  preview: string;
};

export type RecentAnalysisItem = {
  id: string;
  requestId: string;
  requestTitle: string;
  provider: string;
  model: string;
  latencyMs: number;
  fallbackUsed: boolean;
  category: string;
  department: string;
  sentiment: Sentiment;
  priority: Priority;
  summary: string;
  createdAt: Date;
};

export type IntelligenceSnapshot = {
  queue: AiQueueCounts;
  metrics: AiPerformanceMetrics;
  attentionQueue: AttentionQueueItem[];
  pendingDrafts: PendingDraftItem[];
  recentAnalyses: RecentAnalysisItem[];
};

export interface IntelligenceRepository {
  getSnapshot(): Promise<IntelligenceSnapshot>;
}
