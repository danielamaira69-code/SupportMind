import type { AiInfo } from "@/domain/entities/ai-analysis";
import type {
  CommentVisibility,
  HistoryAction,
  Priority,
  RequestStatus,
} from "@/domain/enums/request";

export interface RequestSummary {
  id: string;
  title: string;
  status: RequestStatus;
  priority: Priority;
  createdAt: Date;
  customerName: string;
  assignedAgentName: string | null;
  categoryName: string | null;
}

export interface CommentView {
  id: string;
  content: string;
  visibility: CommentVisibility;
  createdAt: Date;
  authorName: string;
}

export interface HistoryView {
  id: string;
  action: HistoryAction;
  fromValue: string | null;
  toValue: string | null;
  createdAt: Date;
  actorName: string;
}

export interface AttachmentView {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: Date;
}

export interface RequestDetail extends RequestSummary {
  description: string;
  customerId: string;
  assignedAgentId: string | null;
  departmentName: string | null;
  resolvedAt: Date | null;
  satisfactionScore: number | null;
  ai: AiInfo | null;
  comments: CommentView[];
  history: HistoryView[];
  attachments: AttachmentView[];
}

export interface RequestFilters {
  status?: RequestStatus;
  priority?: Priority;
  search?: string;
}