import { ForbiddenError } from "@/domain/errors/app-error";
import type {
  IntelligenceRepository,
  IntelligenceSnapshot,
} from "@/domain/ports/intelligence-repository";
import type { Actor } from "@/domain/rules/request-access";

export type IntelligenceOverview = IntelligenceSnapshot & {
  configuredProviders: string[];
};

type Deps = {
  intelligence: IntelligenceRepository;
  getConfiguredProviders: () => string[];
};

export function makeGetIntelligenceOverview({ intelligence, getConfiguredProviders }: Deps) {
  return async function getIntelligenceOverview(
    actor: Actor | null,
  ): Promise<IntelligenceOverview> {
    if (!actor || actor.role === "CLIENT") {
      throw new ForbiddenError();
    }

    const snapshot = await intelligence.getSnapshot();
    return {
      ...snapshot,
      configuredProviders: getConfiguredProviders(),
    };
  };
}
