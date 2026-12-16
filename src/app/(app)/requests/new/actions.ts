"use server";

import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { ForbiddenError } from "@/domain/errors/app-error";
import type { IncomingAttachmentFile } from "@/domain/ports/attachment-storage";
import { container } from "@/infrastructure/container";
import { requireActor } from "../../current-actor";

async function extractFilesFromFormData(formData: FormData): Promise<IncomingAttachmentFile[]> {
  const entries = formData.getAll("attachments");
  const files: IncomingAttachmentFile[] = [];

  for (const entry of entries) {
    if (typeof entry === "object" && entry !== null && "arrayBuffer" in entry && "size" in entry) {
      const file = entry as File;
      if (file.size === 0 && !file.name) continue;
      const arrayBuffer = await file.arrayBuffer();
      files.push({
        fileName: file.name || "evidencia",
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        buffer: Buffer.from(arrayBuffer),
      });
    }
  }

  return files;
}

export async function createRequestAction(_previous: string | undefined, formData: FormData) {
  const actor = await requireActor();
  const files = await extractFilesFromFormData(formData);

  let id: string;
  try {
    ({ id } = await container.createRequest(
      actor,
      {
        title: String(formData.get("title") ?? ""),
        description: String(formData.get("description") ?? ""),
      },
      files,
    ));
  } catch (error) {
    if (error instanceof ZodError) return error.issues[0]?.message ?? "Datos inválidos.";
    if (error instanceof ForbiddenError) return "Solo los clientes pueden crear solicitudes.";
    if (error instanceof Error && error.message) return error.message;
    throw error;
  }

  redirect(`/requests/${id}`);
}