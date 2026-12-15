export const REQUEST_STATUSES = ["NEW", "PENDING", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type Priority = (typeof PRIORITIES)[number];

export type CommentVisibility = "INTERNAL" | "PUBLIC";
export type HistoryAction =
  | "CREATED"
  | "STATUS_CHANGED"
  | "PRIORITY_CHANGED"
  | "ASSIGNED"
  | "EDITED" // título y/o descripción modificados
  | "DELETED" // borrado lógico
  | "SATISFACTION_RATED" // el cliente valoró la atención
  | "REPLY_PUBLISHED"; // un borrador asistido fue aprobado y publicado