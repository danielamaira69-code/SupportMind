import { Prisma } from "@/infrastructure/db/generated/client";
import { prisma } from "@/infrastructure/db/client";
import type {
  CategoryMetric,
  DashboardOverview,
  FrequentIssue,
  TrendPoint,
} from "@/domain/entities/dashboard";
import type { DashboardActorScope, DashboardRepository } from "@/domain/ports/dashboard-repository";

type KpiRow = {
  total: bigint | number;
  pending: bigint | number;
  in_progress: bigint | number;
  resolved: bigint | number;
  urgent: bigint | number;
  avg_resolution_hours: number | string | null;
  avg_satisfaction: number | string | null;
};

type CategoryRow = {
  category_id: string | null;
  category_name: string | null;
  count: bigint | number;
};

type TrendRow = {
  day: string;
  created: bigint | number;
  resolved: bigint | number;
};

type FrequentRow = {
  title: string;
  count: bigint | number;
  priority: FrequentIssue["priority"];
  status: FrequentIssue["status"];
  sentiment: FrequentIssue["sentiment"];
};

function toNum(v: bigint | number | string | null | undefined): number {
  if (v === null || v === undefined) return 0;
  const n = typeof v === "bigint" ? Number(v) : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function toNullableAvg(v: bigint | number | string | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const n = typeof v === "bigint" ? Number(v) : Number(v);
  return Number.isFinite(n) ? Number(n.toFixed(1)) : null;
}

export class PrismaDashboardRepository implements DashboardRepository {
  async getOverview(scope: DashboardActorScope, days = 14): Promise<DashboardOverview> {
    // Un CLIENT solo puede consultar métricas de sus propias solicitudes.
    const ownerFilter =
      scope.role === "CLIENT"
        ? Prisma.sql`AND r."customerId" = ${scope.userId}`
        : Prisma.empty;

    const sinceDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const kpiRows: KpiRow[] = await prisma.$queryRaw`
      SELECT
        COUNT(*)::bigint AS total,
        COUNT(*) FILTER (WHERE r."status" IN ('NEW', 'PENDING'))::bigint AS pending,
        COUNT(*) FILTER (WHERE r."status" = 'IN_PROGRESS')::bigint AS in_progress,
        COUNT(*) FILTER (WHERE r."status" IN ('RESOLVED', 'CLOSED'))::bigint AS resolved,
        COUNT(*) FILTER (WHERE r."priority" = 'URGENT' AND r."status" NOT IN ('RESOLVED', 'CLOSED'))::bigint AS urgent,
        AVG(EXTRACT(EPOCH FROM (r."resolvedAt" - r."createdAt")) / 3600.0)
          FILTER (WHERE r."resolvedAt" IS NOT NULL) AS avg_resolution_hours,
        AVG(r."satisfactionScore"::numeric)
          FILTER (WHERE r."satisfactionScore" IS NOT NULL) AS avg_satisfaction
      FROM "SupportRequest" r
      WHERE r."deletedAt" IS NULL
      ${ownerFilter}
    `;

    const categoryRows: CategoryRow[] = await prisma.$queryRaw`
      SELECT
        c."id" AS category_id,
        COALESCE(c."name", 'Sin categoría') AS category_name,
        COUNT(*)::bigint AS count
      FROM "SupportRequest" r
      LEFT JOIN "Category" c ON c."id" = r."categoryId"
      WHERE r."deletedAt" IS NULL
      ${ownerFilter}
      GROUP BY c."id", c."name"
      ORDER BY count DESC, category_name ASC
      LIMIT 8
    `;

    const trendRows: TrendRow[] = await prisma.$queryRaw`
      SELECT
        TO_CHAR(DATE_TRUNC('day', r."createdAt" AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
        COUNT(*)::bigint AS created,
        COUNT(*) FILTER (WHERE r."resolvedAt" IS NOT NULL)::bigint AS resolved
      FROM "SupportRequest" r
      WHERE r."deletedAt" IS NULL
        AND r."createdAt" >= ${sinceDate}
      ${ownerFilter}
      GROUP BY DATE_TRUNC('day', r."createdAt" AT TIME ZONE 'UTC')
      ORDER BY day ASC
    `;

    const frequentRows: FrequentRow[] = await prisma.$queryRaw`
      SELECT
        r."title" AS title,
        COUNT(*)::bigint AS count,
        MAX(r."priority")::text::"Priority" AS priority,
        MAX(r."status")::text::"RequestStatus" AS status,
        (
          SELECT a."sentiment"
          FROM "AiAnalysis" a
          WHERE a."requestId" = (
            SELECT r2."id"
            FROM "SupportRequest" r2
            WHERE r2."title" = r."title" AND r2."deletedAt" IS NULL
            ORDER BY r2."createdAt" DESC
            LIMIT 1
          )
          ORDER BY a."createdAt" DESC
          LIMIT 1
        ) AS sentiment
      FROM "SupportRequest" r
      WHERE r."deletedAt" IS NULL
      ${ownerFilter}
      GROUP BY r."title"
      HAVING COUNT(*) >= 1
      ORDER BY count DESC, MAX(r."createdAt") DESC
      LIMIT 5
    `;

    const row = kpiRows[0];

    const byCategory: CategoryMetric[] = categoryRows.map((c: CategoryRow) => ({
      categoryId: c.category_id,
      categoryName: c.category_name ?? "Sin categoría",
      count: toNum(c.count),
    }));

    const trends: TrendPoint[] = trendRows.map((t: TrendRow) => ({
      day: t.day,
      created: toNum(t.created),
      resolved: toNum(t.resolved),
    }));

    const frequentIssues: FrequentIssue[] = frequentRows.map((f: FrequentRow) => ({
      title: f.title,
      count: toNum(f.count),
      priority: f.priority,
      status: f.status,
      sentiment: f.sentiment,
    }));

    return {
      kpis: {
        total: toNum(row?.total),
        pending: toNum(row?.pending),
        inProgress: toNum(row?.in_progress),
        resolved: toNum(row?.resolved),
        urgent: toNum(row?.urgent),
        avgResolutionHours: toNullableAvg(row?.avg_resolution_hours),
        avgSatisfaction: toNullableAvg(row?.avg_satisfaction),
      },
      byCategory,
      trends,
      frequentIssues,
    };
  }
}