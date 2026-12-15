import type { HistoryAction, Priority, RequestStatus } from "@/domain/enums/request";

export const STATUS_LABELS: Record<RequestStatus, string> = {
  NEW: "Nueva",
  PENDING: "Pendiente",
  IN_PROGRESS: "En proceso",
  RESOLVED: "Resuelta",
  CLOSED: "Cerrada",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  LOW: "Baja",
  MEDIUM: "Media",
  HIGH: "Alta",
  URGENT: "Urgente",
};

export const HISTORY_LABELS: Record<HistoryAction, string> = {
  CREATED: "Solicitud creada",
  STATUS_CHANGED: "Cambio de estado",
  PRIORITY_CHANGED: "Cambio de prioridad",
  ASSIGNED: "Asignación",
  EDITED: "Solicitud editada",
  DELETED: "Solicitud eliminada",
  SATISFACTION_RATED: "Valoración de satisfacción",
  REPLY_PUBLISHED: "Respuesta asistida publicada",
};

// Texto que acompaña a cada entrada del historial:
//  - cambio con origen y destino  -> ": Nueva → En proceso"
//  - solo destino (editada, valorada) -> ": título y descripción"
//  - creada / eliminada -> sin detalle
export function historyDetail(entry: {
  action: HistoryAction;
  fromValue: string | null;
  toValue: string | null;
}): string {
  if (entry.fromValue && entry.toValue) {
    return `: ${formatValue(entry.fromValue)} → ${formatValue(entry.toValue)}`;
  }
  if (entry.toValue && entry.action !== "CREATED") return `: ${entry.toValue}`;
  return "";
}

// Convierte un valor guardado ("IN_PROGRESS") en su etiqueta ("En proceso").
export function formatValue(value: string): string {
  const statuses = STATUS_LABELS as Record<string, string>;
  const priorities = PRIORITY_LABELS as Record<string, string>;
  return statuses[value] ?? priorities[value] ?? value;
}

const STATUS_STYLES: Record<RequestStatus, string> = {
  NEW: "bg-info/15 text-info",
  PENDING: "bg-warning/15 text-warning",
  IN_PROGRESS: "bg-latte-300/30 text-cocoa-700",
  RESOLVED: "bg-success/15 text-success",
  CLOSED: "bg-beige-200 text-cocoa-600",
};

const PRIORITY_STYLES: Record<Priority, string> = {
  LOW: "bg-beige-100 text-cocoa-600",
  MEDIUM: "bg-info/15 text-info",
  HIGH: "bg-warning/15 text-warning",
  URGENT: "bg-danger/15 text-danger",
};

const BASE = "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium";

export function StatusBadge({ status }: { status: RequestStatus }) {
  return <span className={`${BASE} ${STATUS_STYLES[status]}`}>{STATUS_LABELS[status]}</span>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`${BASE} ${PRIORITY_STYLES[priority]}`}>{PRIORITY_LABELS[priority]}</span>;
}