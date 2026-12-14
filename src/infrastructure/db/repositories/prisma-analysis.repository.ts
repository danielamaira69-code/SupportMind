
import type {
  AnalysisCatalog,
  AnalysisRepository,
  AnalysisSource,
  NewAiAnalysis,
} from "@/domain/ports/analysis-repository";
import { prisma } from "@/infrastructure/db/client";

const SWEEP_BATCH = 50; // Tope por barrido: evita encolar cientos de golpe

export class PrismaAnalysisRepository implements AnalysisRepository {
  // RECLAMAR: UPDATE condicional = candado atómico
  // Solo un trabajador consigue pasar la solicitud a PROCESSING.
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

    return prisma.supportRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        title: true,
        description: true,
      },
    });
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

  // GUARDAR: análisis + DONE + categoría/departamento, todo atómico
  async saveResult(
    requestId: string,
    result: NewAiAnalysis,
  ): Promise<void> {
    // La IA devuelve nombres; aquí se convierten a IDs.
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

  // BARRIDO: recupera solicitudes que llevan demasiado tiempo sin analizarse.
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
