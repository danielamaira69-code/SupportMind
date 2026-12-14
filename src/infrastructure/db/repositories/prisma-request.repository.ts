//El INSERT real en la base
import type { RequestDetail, RequestFilters, RequestSummary } from "@/domain/entities/request";
import { offsetFor, type PageParams } from "@/domain/entities/pagination";
import type { Priority, RequestStatus } from "@/domain/enums/request";
import type {
  NewComment,
  NewRequest,
  RequestChange,
  RequestPage,
  RequestRepository,
  RequestState,
} from "@/domain/ports/request-repository";
import type { RequestScope } from "@/domain/rules/request-access";
import { prisma } from "@/infrastructure/db/client";

// ── FILTRO POR ROL: traduce el alcance del actor a una condición SQL ──
// Siempre excluye las solicitudes con borrado lógico.
function scopeWhere(scope: RequestScope) {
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

// ── FILTRO COMPLETO: rol + filtros de la pantalla ──
// Todo va dentro de AND: el filtro del rol se cumple SIEMPRE, y los demás
// solo lo estrechan. Un {} vacío significa "sin condición".
function whereFor(scope: RequestScope, filters: RequestFilters) {
  const { status, priority, search } = filters;
  return {
    AND: [
      scopeWhere(scope),
      status ? { status } : {},
      priority ? { priority } : {},
      search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" as const } },
              { description: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {},
    ],
  };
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

  // ── LISTAR: una página, más recientes primero, con el total ──
  async list(
    scope: RequestScope,
    filters: RequestFilters,
    page: PageParams,
  ): Promise<RequestPage> {
    const where = whereFor(scope, filters);

    // Las dos consultas son independientes: se lanzan a la vez.
    const [rows, total] = await Promise.all([
      prisma.supportRequest.findMany({
        where,
        // El desempate por id hace estable la paginación: sin él, dos filas
        // con el mismo createdAt podrían repetirse o saltarse entre páginas.
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: offsetFor(page),
        take: page.pageSize,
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
      }),
      // El total usa EXACTAMENTE el mismo "where": si no, "página 1 de N"
      // mostraría un número distinto de lo que realmente se lista.
      prisma.supportRequest.count({ where }),
    ]);

    return { items: rows.map(toSummary), total };
  }

  // ── DETALLE: con comentarios (filtrados por visibilidad) e historial ──
  async findById(
    id: string,
    options: { includeInternalComments: boolean; includeAnalysis: boolean },
  ) {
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
        // Solo el análisis más reciente, y solo si el actor puede verlo:
        // con take: 0 la consulta no trae nada para un cliente.
        aiAnalyses: {
          orderBy: { createdAt: "desc" },
          take: options.includeAnalysis ? 1 : 0,
        },
      },
    });
    if (!row) return null;

    const latest = row.aiAnalyses[0];

    const detail: RequestDetail = {
      ...toSummary(row),
      description: row.description,
      customerId: row.customerId,
      assignedAgentId: row.assignedAgentId,
      departmentName: row.department?.name ?? null,
      resolvedAt: row.resolvedAt,
      satisfactionScore: row.satisfactionScore,
      ai: options.includeAnalysis
        ? {
            status: row.aiStatus,
            analysis: latest
              ? {
                  category: latest.category,
                  intent: latest.intent,
                  sentiment: latest.sentiment,
                  priority: latest.priority,
                  department: latest.department,
                  keywords: latest.keywords,
                  summary: latest.summary,
                  recommendation: latest.recommendation,
                  provider: latest.provider,
                  model: latest.model,
                  latencyMs: latest.latencyMs,
                  fallbackUsed: latest.fallbackUsed,
                  createdAt: latest.createdAt,
                }
              : null,
          }
        : null,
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
        title: true,
        description: true,
        status: true,
        priority: true,
        customerId: true,
        assignedAgentId: true,
        satisfactionScore: true,
        assignedAgent: { select: { name: true } },
      },
    });
    if (!row) return null;
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      status: row.status,
      priority: row.priority,
      customerId: row.customerId,
      assignedAgentId: row.assignedAgentId,
      assignedAgentName: row.assignedAgent?.name ?? null,
      satisfactionScore: row.satisfactionScore,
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