import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  MAX_ATTACHMENT_SIZE_BYTES,
  type AttachmentStorage,
  type IncomingAttachmentFile,
  type StoredAttachmentRecord,
} from "@/domain/ports/attachment-storage";
import { prisma } from "@/infrastructure/db/client";

const EXT_BY_MIME: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};

function getStorageRoot(): string {
  const configured = process.env.ATTACHMENTS_DIR?.trim();
  return configured ? path.resolve(configured) : path.resolve(process.cwd(), "storage", "attachments");
}

export function validateAttachmentFile(file: IncomingAttachmentFile): void {
  if (file.sizeBytes <= 0) {
    throw new Error(`El archivo "${file.fileName}" está vacío.`);
  }
  if (file.sizeBytes > MAX_ATTACHMENT_SIZE_BYTES) {
    throw new Error(`El archivo "${file.fileName}" supera el límite de 5 MB.`);
  }
  if (!ALLOWED_ATTACHMENT_MIME_TYPES.includes(file.mimeType as (typeof ALLOWED_ATTACHMENT_MIME_TYPES)[number])) {
    throw new Error(`Tipo de archivo no permitido en "${file.fileName}". Solo se aceptan PDF e imágenes (PNG, JPEG, WEBP).`);
  }
}

export class LocalAttachmentStorage implements AttachmentStorage {
  async saveForRequest(
    requestId: string,
    file: IncomingAttachmentFile,
    extractedText: string | null,
  ): Promise<StoredAttachmentRecord> {
    validateAttachmentFile(file);

    const root = getStorageRoot();
    const ext = EXT_BY_MIME[file.mimeType] ?? "";
    const storageKey = `${requestId}/${randomUUID()}${ext}`;
    const fullPath = path.resolve(root, storageKey);

    if (!fullPath.startsWith(root + path.sep)) {
      throw new Error("Ruta de almacenamiento inválida.");
    }

    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, file.buffer);

    const safeName = path.basename(file.fileName).slice(0, 180) || `evidencia${ext}`;

    return prisma.requestAttachment.create({
      data: {
        requestId,
        fileName: safeName,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
        storageKey,
        extractedText,
      },
      select: {
        id: true,
        fileName: true,
        mimeType: true,
        sizeBytes: true,
        storageKey: true,
        extractedText: true,
      },
    });
  }

  async readStreamOrBuffer(storageKey: string): Promise<Buffer> {
    const root = getStorageRoot();
    const fullPath = path.resolve(root, storageKey);
    if (!fullPath.startsWith(root + path.sep)) {
      throw new Error("Ruta de archivo no permitida.");
    }
    return readFile(fullPath);
  }
}