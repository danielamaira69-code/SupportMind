//El INSERT real en la base
import type { RequestDetail, RequestSummary } from "@/domain/entities/request";
import type { Priority, RequestStatus } from "@/domain/enums/request";
import type {
  NewComment,
  NewRequest,
  RequestChange,
  RequestRepository,
  RequestState,
} from "@/domain/ports/request-repository";
import type { RequestScope } from "@/domain/rules/request-access";
import { prisma } from "@/infrastructure/db/client";

// ── FILTRO POR ROL: traduce el alcance del actor a una condición SQL ──
// Siempre excluye las solicitudes con borrado lógico.
function whereFor(scope: RequestScope) {
  switch (scope.kind) {
    case "all":
      return { deletedAt: null };
    case "customer":
      return { deletedAt: null, customerId: scope.userId };
    case "agent":
      return {
        deletedAt: null,
        OR: [{ assignedAgentId: scope.userId }, { assignedAgentId: null }],
      };
  }
}

function toSummary(row: {
  id: string;
  title: string;
  status: RequestStatus;
  priority: Priority;
  createdAt: Date;
  customer: { name: string };
  assignedAgent: { name: string } | null;
  category: { name: string } | null;
}): RequestSummary {
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    priority: row.priority,
    createdAt: row.createdAt,
    customerName: row.customer.name,
    assignedAgentName: row.assignedAgent?.name ?? null,
    categoryName: row.category?.name ?? null,
  };
}

export class PrismaRequestRepository implements RequestRepository {
  // ── CREAR: solicitud + primera entrada de historial, en una sola operación ──
  async create(data: NewRequest) {
    return prisma.supportRequest.create({
      data: {
        title: data.title,
        description: data.description,
        customerId: data.customerId,
        history: {
          create: { action: "CREATED", toValue: "NEW", actorId: data.customerId },
        },
      },
      select: { id: true },
    });
  }

    // ── COMENTAR: un INSERT en la tabla RequestComment ──
  async addComment(data: NewComment): Promise<void> {
    await prisma.requestComment.create({ data });
  }

  // ── LISTAR: más recientes primero, con tope hasta añadir paginación (3c) ──
  async list(scope: RequestScope) {
    const rows = await prisma.supportRequest.findMany({
      where: whereFor(scope),
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        createdAt: true,
        customer: { select: { name: true } },
        assignedAgent: { select: { name: true } },
        category: { select: { name: true } },
      },
    });
    return rows.map(toSummary);
  }

  // ── DETALLE: con comentarios (filtrados por visibilidad) e historial ──
  async findById(id: string, options: { includeInternalComments: boolean }) {
    const row = await prisma.supportRequest.findFirst({
      where: { id, deletedAt: null },
      include: {
        customer: { select: { name: true } },
        assignedAgent: { select: { name: true } },
        category: { select: { name: true } },
        department: { select: { name: true } },
        comments: {
          where: options.includeInternalComments ? {} : { visibility: "PUBLIC" as const },
          orderBy: { createdAt: "asc" },
          include: { author: { select: { name: true } } },
        },
        history: {
          orderBy: { createdAt: "asc" },
          include: { actor: { select: { name: true } } },
        },
      },
    });
    if (!row) return null;

    const detail: RequestDetail = {
      ...toSummary(row),
      description: row.description,
      customerId: row.customerId,
      assignedAgentId: row.assignedAgentId,
      departmentName: row.department?.name ?? null,
      resolvedAt: row.resolvedAt,
      comments: row.comments.map((c) => ({
        id: c.id,
        content: c.content,
        visibility: c.visibility,
        createdAt: c.createdAt,
        authorName: c.author.name,
      })),
      history: row.history.map((h) => ({
        id: h.id,
        action: h.action,
        fromValue: h.fromValue,
        toValue: h.toValue,
        createdAt: h.createdAt,
        actorName: h.actor.name,
      })),
    };
    return detail;
  }

  // ── ESTADO ACTUAL: lo mínimo para validar un cambio ──
  async getState(id: string): Promise<RequestState | null> {
    const row = await prisma.supportRequest.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        status: true,
        priority: true,
        customerId: true,
        assignedAgentId: true,
        assignedAgent: { select: { name: true } },
      },
    });
    if (!row) return null;
    return {
      id: row.id,
      status: row.status,
      priority: row.priority,
      customerId: row.customerId,
      assignedAgentId: row.assignedAgentId,
      assignedAgentName: row.assignedAgent?.name ?? null,
    };
  }

  // ── ACTUALIZAR: campos + historial en UNA sola operación atómica ──
  async update(id: string, change: RequestChange): Promise<void> {
    await prisma.supportRequest.update({
      where: { id },
      data: {
        ...change.data,
        history: {
          create: change.history.map((h) => ({
            action: h.action,
            fromValue: h.fromValue,
            toValue: h.toValue,
            actorId: change.actorId,
          })),
        },
      },
    });
  }
}