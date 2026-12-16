import type {
  AnalysisCatalog,
  AnalysisRepository,
  AnalysisSource,
  NewAiAnalysis,
} from "@/domain/ports/analysis-repository";
import { prisma } from "@/infrastructure/db/client";

const SWEEP_BATCH = 50;

export class PrismaAnalysisRepository implements AnalysisRepository {
  async claim(requestId: string): Promise<AnalysisSource | null> {
    const claimed = await prisma.supportRequest.updateMany({
      where: {
        id: requestId,
        deletedAt: null,
        aiStatus: { in: ["PENDING", "FAILED"] },
      },
      data: { aiStatus: "PROCESSING" },
    });

    if (claimed.count === 0) return null;

    const req = await prisma.supportRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        title: true,
        description: true,
        attachments: {
          where: { extractedText: { not: null } },
          orderBy: { createdAt: "asc" },
          select: { fileName: true, extractedText: true },
        },
      },
    });

    if (!req) return null;

    const attachmentExcerpt = req.attachments
      .filter((a) => Boolean(a.extractedText))
      .map((a) => `[${a.fileName}]: ${a.extractedText}`)
      .join("\n")
      .slice(0, 4000);

    return {
      id: req.id,
      title: req.title,
      description: req.description,
      attachmentExcerpt: attachmentExcerpt || null,
    };
  }

  async getCatalog(): Promise<AnalysisCatalog> {
    const [categories, departments] = await Promise.all([
      prisma.category.findMany({
        select: { name: true },
        orderBy: { name: "asc" },
      }),
      prisma.department.findMany({
        select: { name: true },
        orderBy: { name: "asc" },
      }),
    ]);

    return {
      categories: categories.map((c) => c.name),
      departments: departments.map((d) => d.name),
    };
  }

  async saveResult(requestId: string, result: NewAiAnalysis): Promise<void> {
    const [category, department] = await Promise.all([
      prisma.category.findFirst({
        where: {
          name: { equals: result.category, mode: "insensitive" },
        },
        select: { id: true },
      }),
      prisma.department.findFirst({
        where: {
          name: { equals: result.department, mode: "insensitive" },
        },
        select: { id: true },
      }),
    ]);

    await prisma.$transaction([
      prisma.aiAnalysis.create({
        data: {
          requestId,
          provider: result.provider,
          model: result.model,
          latencyMs: result.latencyMs,
          fallbackUsed: result.fallbackUsed,
          category: result.category,
          intent: result.intent,
          sentiment: result.sentiment,
          priority: result.priority,
          department: result.department,
          keywords: result.keywords,
          summary: result.summary,
          recommendation: result.recommendation,
          rawResponse: result.rawResponse,
        },
      }),
      prisma.supportRequest.update({
        where: { id: requestId },
        data: {
          aiStatus: "DONE",
          ...(category && { categoryId: category.id }),
          ...(department && { departmentId: department.id }),
        },
      }),
    ]);
  }

  async markFailed(requestId: string): Promise<void> {
    await prisma.supportRequest.updateMany({
      where: { id: requestId },
      data: { aiStatus: "FAILED" },
    });
  }

  async requeueStale(olderThan: Date): Promise<string[]> {
    const rows = await prisma.supportRequest.findMany({
      where: {
        deletedAt: null,
        aiStatus: { in: ["PENDING", "PROCESSING"] },
        updatedAt: { lt: olderThan },
      },
      select: { id: true },
      take: SWEEP_BATCH,
      orderBy: { updatedAt: "asc" },
    });

    const recoveredIds: string[] = [];

    for (const row of rows) {
      const result = await prisma.supportRequest.updateMany({
        where: {
          id: row.id,
          deletedAt: null,
          aiStatus: { in: ["PENDING", "PROCESSING"] },
          updatedAt: { lt: olderThan },
        },
        data: { aiStatus: "PENDING" },
      });

      if (result.count === 1) {
        recoveredIds.push(row.id);
      }
    }

    return recoveredIds;
  }

  async resetForRetry(requestId: string): Promise<boolean> {
    const result = await prisma.supportRequest.updateMany({
      where: {
        id: requestId,
        deletedAt: null,
        aiStatus: { in: ["FAILED", "DONE"] },
      },
      data: { aiStatus: "PENDING" },
    });

    return result.count === 1;
  }
}