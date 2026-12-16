import { describe, expect, it, vi } from "vitest";
import { makeGetDashboardOverview } from "./get-dashboard-overview";
import type { DashboardRepository } from "@/domain/ports/dashboard-repository";

describe("makeGetDashboardOverview", () => {
  const repo: DashboardRepository = {
    getOverview: vi.fn(async (scope) => ({
      kpis: {
        total: scope.role === "CLIENT" ? 2 : 10,
        pending: 1,
        inProgress: 1,
        resolved: 0,
        urgent: 0,
        avgResolutionHours: null,
        avgSatisfaction: null,
      },
      byCategory: [],
      trends: [],
      frequentIssues: [],
    })),
  };

  const getOverview = makeGetDashboardOverview({ dashboard: repo });

  it("rechaza acceso sin sesión", async () => {
    await expect(getOverview(null, {})).rejects.toThrow();
  });

  it("filtra por userId cuando el rol es CLIENT", async () => {
    const res = await getOverview({ userId: "cli-1", role: "CLIENT" }, { days: 14 });
    expect(repo.getOverview).toHaveBeenCalledWith({ userId: "cli-1", role: "CLIENT" }, 14);
    expect(res.kpis.total).toBe(2);
  });
});