import type { JobQueue } from "@/domain/ports/job-queue";
import { ANALYSIS_QUEUE, getBoss } from "./boss";

export class PgBossQueue implements JobQueue {
  async enqueueAnalysis(requestId: string): Promise<void> {
    const boss = await getBoss("web");
    await boss.send(ANALYSIS_QUEUE, { requestId });
  }
}
