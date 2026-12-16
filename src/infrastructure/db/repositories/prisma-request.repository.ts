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

  async addComment(data: NewComment): Promise<void> {
    await prisma.requestComment.create({ data });
  }

  async list(
    scope: RequestScope,
    filters: RequestFilters,
    page: PageParams,
  ): Promise<RequestPage> {
    const where = whereFor(scope, filters);

    const [rows, total] = await Promise.all([
      prisma.supportRequest.findMany({
        where,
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
      prisma.supportRequest.count({ where }),
    ]);

    return { items: rows.map(toSummary), total };
  }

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
        attachments: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            fileName: true,
            mimeType: true,
            sizeBytes: true,
            createdAt: true,
          },
        },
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
      attachments: row.attachments.map((a) => ({
        id: a.id,
        fileName: a.fileName,
        mimeType: a.mimeType,
        sizeBytes: a.sizeBytes,
        createdAt: a.createdAt,
      })),
    };
    return detail;
  }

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