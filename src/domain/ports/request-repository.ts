import type { RequestDetail, RequestSummary } from "@/domain/entities/request";
import type {
  CommentVisibility,
  HistoryAction,
  Priority,
  RequestStatus,
} from "@/domain/enums/request";
import type { RequestScope } from "@/domain/rules/request-access";


export interface NewRequest {
  title: string;
  description: string;
  customerId: string;
}

// Datos necesarios para guardar un comentario.
export interface NewComment {
  requestId: string;
  authorId: string;
  content: string;
  visibility: CommentVisibility;
}

// Foto mínima del estado actual, para decidir qué cambios son válidos.
export interface RequestState {
  id: string;
  status: RequestStatus;
  priority: Priority;
  customerId: string;
  assignedAgentId: string | null;
  assignedAgentName: string | null;
}

// Un cambio = los campos a modificar + las entradas de historial que genera.
export interface RequestChange {
  data: {
    status?: RequestStatus;
    priority?: Priority;
    assignedAgentId?: string | null;
    resolvedAt?: Date | null;
  };
  history: { action: HistoryAction; fromValue: string | null; toValue: string | null }[];
  actorId: string;
}

export interface RequestRepository {
  create(data: NewRequest): Promise<{ id: string }>;
  list(scope: RequestScope): Promise<RequestSummary[]>;
  findById(
    id: string,
    options: { includeInternalComments: boolean },
  ): Promise<RequestDetail | null>;
  getState(id: string): Promise<RequestState | null>;
  update(id: string, change: RequestChange): Promise<void>;
  addComment(data: NewComment): Promise<void>;
}