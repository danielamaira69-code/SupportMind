import { describe, expect, it, vi } from "vitest";
import { ForbiddenError } from "@/domain/errors/app-error";
import type {
  IntelligenceRepository,
  IntelligenceSnapshot,
} from "@/domain/ports/intelligence-repository";
import { makeGetIntelligenceOverview } from "./get-intelligence-overview";

const sampleSnapshot: IntelligenceSnapshot = {
  queue: { pending: 2, processing: 1, done: 10, failed: 1 },
  metrics: {
    totalAnalyses: 11,
    averageLatencyMs: 1450,
    fallbackCount: 1,
    pendingDrafts: 3,
    publishedDrafts: 5,
  },
  attentionQueue: [],
  pendingDrafts: [],
  recentAnalyses: [],
};

describe("makeGetIntelligenceOverview", () => {
  it("rechaza acceso sin sesión o con rol CLIENT", async () => {
    const repo: IntelligenceRepository = {
      getSnapshot: vi.fn().mockResolvedValue(sampleSnapshot),
    };
    const getOverview = makeGetIntelligenceOverview({
      intelligence: repo,
      getConfiguredProviders: () => ["groq", "gemini"],
    });

    await expect(getOverview(null)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(getOverview({ id: "u-client", role: "CLIENT" })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    expect(repo.getSnapshot).not.toHaveBeenCalled();
  });

  it("retorna el snapshot y proveedores configurados para AGENT y ADMIN", async () => {
    const repo: IntelligenceRepository = {
      getSnapshot: vi.fn().mockResolvedValue(sampleSnapshot),
    };
    const getOverview = makeGetIntelligenceOverview({
      intelligence: repo,
      getConfiguredProviders: () => ["groq", "gemini"],
    });

    const agentResult = await getOverview({ id: "u-agent", role: "AGENT" });
    expect(agentResult.configuredProviders).toEqual(["groq", "gemini"]);
    expect(agentResult.metrics.totalAnalyses).toBe(11);

    const adminResult = await getOverview({ id: "u-admin", role: "ADMIN" });
    expect(adminResult.queue.done).toBe(10);
    expect(repo.getSnapshot).toHaveBeenCalledTimes(2);
  });
});
