import type { AiInfo } from "@/domain/entities/ai-analysis";
import type {
  CommentVisibility,
  HistoryAction,
  Priority,
  RequestStatus,
} from "@/domain/enums/request";

// Lo que se muestra en el LISTADO: datos mínimos y nombres ya resueltos.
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

// Lo que se muestra en el DETALLE: el resumen más todo el contexto.
export interface RequestDetail extends RequestSummary {
  description: string;
  customerId: string;
  assignedAgentId: string | null;
  departmentName: string | null;
  resolvedAt: Date | null;
  satisfactionScore: number | null; // 1 a 5, lo registra el cliente
  ai: AiInfo | null; // null para clientes: el análisis es interno
  comments: CommentView[];
  history: HistoryView[];
}

// Filtros opcionales del listado. Todos son "AND": si hay estado y
// prioridad, la solicitud debe cumplir ambos.
// "search" es texto libre que se buscará en título y descripción.
export interface RequestFilters {
  status?: RequestStatus;
  priority?: Priority;
  search?: string;
}
