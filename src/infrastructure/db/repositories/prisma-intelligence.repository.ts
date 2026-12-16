import type {
  IntelligenceRepository,
  IntelligenceSnapshot,
} from "@/domain/ports/intelligence-repository";
import { prisma } from "@/infrastructure/db/client";

export class PrismaIntelligenceRepository implements IntelligenceRepository {
  async getSnapshot(): Promise<IntelligenceSnapshot> {
    const [
      statusGroups,
      analysisAggregate,
      fallbackCount,
      pendingDraftsCount,
      publishedDraftsCount,
      attentionRows,
      draftRows,
      recentRows,
    ] = await Promise.all([
      prisma.supportRequest.groupBy({
        by: ["aiStatus"],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      prisma.aiAnalysis.aggregate({
        _count: { _all: true },
        _avg: { latencyMs: true },
      }),
      prisma.aiAnalysis.count({
        where: { fallbackUsed: true },
      }),
      prisma.replyDraft.count({
        where: { status: "DRAFT", request: { deletedAt: null } },
      }),
      prisma.replyDraft.count({
        where: { status: "PUBLISHED", request: { deletedAt: null } },
      }),
      prisma.supportRequest.findMany({
        where: {
          deletedAt: null,
          aiStatus: { in: ["FAILED", "PROCESSING", "PENDING"] },
        },
        select: {
          id: true,
          title: true,
          aiStatus: true,
          priority: true,
          updatedAt: true,
        },
        orderBy: [{ aiStatus: "asc" }, { updatedAt: "asc" }],
        take: 10,
      }),
      prisma.replyDraft.findMany({
        where: {
          status: "DRAFT",
          request: { deletedAt: null },
        },
        select: {
          id: true,
          suggestedText: true,
          editedText: true,
          provider: true,
          createdAt: true,
          request: { select: { id: true, title: true } },
          createdBy: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.aiAnalysis.findMany({
        where: { request: { deletedAt: null } },
        select: {
          id: true,
          provider: true,
          model: true,
          latencyMs: true,
          fallbackUsed: true,
          category: true,
          department: true,
          sentiment: true,
          priority: true,
          summary: true,
          createdAt: true,
          request: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);

    const queue = { pending: 0, processing: 0, done: 0, failed: 0 };
    for (const group of statusGroups) {
      if (group.aiStatus === "PENDING") queue.pending = group._count._all;
      if (group.aiStatus === "PROCESSING") queue.processing = group._count._all;
      if (group.aiStatus === "DONE") queue.done = group._count._all;
      if (group.aiStatus === "FAILED") queue.failed = group._count._all;
    }

    return {
      queue,
      metrics: {
        totalAnalyses: analysisAggregate._count._all,
        averageLatencyMs:
          analysisAggregate._avg.latencyMs !== null
            ? Math.round(analysisAggregate._avg.latencyMs)
            : null,
        fallbackCount,
        pendingDrafts: pendingDraftsCount,
        publishedDrafts: publishedDraftsCount,
      },
      attentionQueue: attentionRows.map((row) => ({
        requestId: row.id,
        title: row.title,
        aiStatus: row.aiStatus,
        priority: row.priority,
        updatedAt: row.updatedAt,
      })),
      pendingDrafts: draftRows.map((row) => {
        const text = (row.editedText ?? row.suggestedText).trim();
        return {
          draftId: row.id,
          requestId: row.request.id,
          requestTitle: row.request.title,
          creatorName: row.createdBy.name,
          provider: row.provider,
          createdAt: row.createdAt,
          preview: text.length > 140 ? `${text.slice(0, 140)}…` : text,
        };
      }),
      recentAnalyses: recentRows.map((row) => ({
        id: row.id,
        requestId: row.request.id,
        requestTitle: row.request.title,
        provider: row.provider,
        model: row.model,
        latencyMs: row.latencyMs,
        fallbackUsed: row.fallbackUsed,
        category: row.category,
        department: row.department,
        sentiment: row.sentiment,
        priority: row.priority,
        summary: row.summary,
        createdAt: row.createdAt,
      })),
    };
  }
}
