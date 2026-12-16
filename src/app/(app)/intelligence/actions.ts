"use server";

import { revalidatePath } from "next/cache";
import { ForbiddenError, NotFoundError } from "@/domain/errors/app-error";
import { container } from "@/infrastructure/container";
import { requireActor } from "../current-actor";

export async function retryFromIntelligenceAction(requestId: string): Promise<void> {
  const actor = await requireActor();

  try {
    await container.retryAnalysis(actor, requestId);
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) return;
    throw error;
  }

  revalidatePath("/intelligence");
  revalidatePath(`/requests/${requestId}`);
}
