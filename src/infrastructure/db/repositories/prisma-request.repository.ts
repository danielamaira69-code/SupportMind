import type { RequestDetail, RequestSummary } from "@/domain/entities/request";
import type { Priority, RequestStatus } from "@/domain/enums/request";
import type { NewRequest, RequestRepository } from "@/domain/ports/request-repository";
import type { RequestScope } from "@/domain/rules/request-access";
import { prisma } from "@/infrastructure/db/client";

// ── FILTRO POR ROL: traduce el alcance del actor a una condición SQL ──
// Siempre excluye las solicitudes con borrado lógico (deletedAt).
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

// ── Convierte una fila de la base en el resumen del dominio ──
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
  // ── CREAR: la solicitud y su primera entrada de historial, en una sola
  // operación atómica (o se guardan las dos, o ninguna) ──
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

  // ── LISTAR: más recientes primero, con tope de seguridad hasta que
  // añadamos paginación y filtros (Etapa 3c) ──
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

  // ── DETALLE: una solicitud con sus comentarios e historial ──
  async findById(id: string, options: { includeInternalComments: boolean }) {
    const row = await prisma.supportRequest.findFirst({
      where: { id, deletedAt: null },
      include: {
        customer: { select: { name: true } },
        assignedAgent: { select: { name: true } },
        category: { select: { name: true } },
        department: { select: { name: true } },
        comments: {
          // Filtro en la base: un cliente solo recibe los comentarios públicos.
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
}