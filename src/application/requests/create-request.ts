import { ForbiddenError } from "@/domain/errors/app-error";
import {
  MAX_ATTACHMENTS_PER_REQUEST,
  type AttachmentStorage,
  type IncomingAttachmentFile,
} from "@/domain/ports/attachment-storage";
import type { JobQueue } from "@/domain/ports/job-queue";
import type { RequestRepository } from "@/domain/ports/request-repository";
import { canCreateRequest, type Actor } from "@/domain/rules/request-access";
import { createRequestSchema } from "./schemas";

export type PdfExtractor = (buffer: Buffer) => Promise<string | null>;

export function makeCreateRequest(deps: {
  requests: RequestRepository;
  queue: JobQueue;
  attachments?: AttachmentStorage;
  extractPdfText?: PdfExtractor;
}) {
  return async (
    actor: Actor,
    input: unknown,
    files: IncomingAttachmentFile[] = [],
  ): Promise<{ id: string }> => {
    if (!canCreateRequest(actor)) throw new ForbiddenError();

    const data = createRequestSchema.parse(input);

    if (files.length > MAX_ATTACHMENTS_PER_REQUEST) {
      throw new Error(`Puedes adjuntar como máximo ${MAX_ATTACHMENTS_PER_REQUEST} archivos por solicitud.`);
    }

    const created = await deps.requests.create({ ...data, customerId: actor.id });

    if (files.length > 0 && deps.attachments) {
      for (const file of files) {
        const extractedText =
          file.mimeType === "application/pdf" && deps.extractPdfText
            ? await deps.extractPdfText(file.buffer)
            : null;
        await deps.attachments.saveForRequest(created.id, file, extractedText);
      }
    }

    try {
      await deps.queue.enqueueAnalysis(created.id);
    } catch {
      // Intencional: el barrido se encarga.
    }

    return created;
  };
}