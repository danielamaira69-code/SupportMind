import type { DashboardOverview } from "../entities/dashboard";

export type DashboardActorScope = {
  userId: string;
  role: "ADMIN" | "AGENT" | "CLIENT";
};

export interface DashboardRepository {
  getOverview(scope: DashboardActorScope, days?: number): Promise<DashboardOverview>;
}