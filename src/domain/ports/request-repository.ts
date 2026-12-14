import type { RequestDetail, RequestFilters, RequestSummary } from "@/domain/entities/request";
import type { PageParams } from "@/domain/entities/pagination";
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
  title: string;
  description: string;
  status: RequestStatus;
  priority: Priority;
  customerId: string;
  assignedAgentId: string | null;
  assignedAgentName: string | null;
  satisfactionScore: number | null;
}

// Un cambio = los campos a modificar + las entradas de historial que genera.
export interface RequestChange {
  data: {
    title?: string;
    description?: string;
    status?: RequestStatus;
    priority?: Priority;
    assignedAgentId?: string | null;
    resolvedAt?: Date | null;
    satisfactionScore?: number;
    deletedAt?: Date | null; // borrado lógico: una fecha = eliminada
  };
  history: { action: HistoryAction; fromValue: string | null; toValue: string | null }[];
  actorId: string;
}
// Lo que devuelve el repositorio: las filas de UNA página y el total de
// filas que cumplen los filtros. El caso de uso calcula el resto.
export interface RequestPage {
  items: RequestSummary[];
  total: number;
}

export interface RequestRepository {
  create(data: NewRequest): Promise<{ id: string }>;
  list(scope: RequestScope, filters: RequestFilters, page: PageParams): Promise<RequestPage>;
  findById(
    id: string,
    // Ambos flags se aplican EN LA CONSULTA: lo que el actor no puede ver
    // ni siquiera sale de la base de datos.
    options: { includeInternalComments: boolean; includeAnalysis: boolean },
  ): Promise<RequestDetail | null>;
  getState(id: string): Promise<RequestState | null>;
  update(id: string, change: RequestChange): Promise<void>;
  addComment(data: NewComment): Promise<void>;
}