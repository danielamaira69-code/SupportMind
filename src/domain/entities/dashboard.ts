import type { Priority, RequestStatus } from "@/domain/enums/request";
import type { Sentiment } from "@/domain/enums/ai";

export type DashboardKpis = {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
  urgent: number;
  avgResolutionHours: number | null;
  avgSatisfaction: number | null;
};

export type CategoryMetric = {
  categoryId: string | null;
  categoryName: string;
  count: number;
};

export type TrendPoint = {
  day: string;
  created: number;
  resolved: number;
};

export type FrequentIssue = {
  title: string;
  count: number;
  priority: Priority;
  status: RequestStatus;
  sentiment: Sentiment | null;
};

export type DashboardOverview = {
  kpis: DashboardKpis;
  byCategory: CategoryMetric[];
  trends: TrendPoint[];
  frequentIssues: FrequentIssue[];
};