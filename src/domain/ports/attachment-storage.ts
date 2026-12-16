export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export type AllowedAttachmentMimeType = (typeof ALLOWED_ATTACHMENT_MIME_TYPES)[number];

export const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_ATTACHMENTS_PER_REQUEST = 5;

export interface IncomingAttachmentFile {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  buffer: Buffer;
}

export interface StoredAttachmentRecord {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  extractedText: string | null;
}

export interface AttachmentStorage {
  saveForRequest(
    requestId: string,
    file: IncomingAttachmentFile,
    extractedText: string | null,
  ): Promise<StoredAttachmentRecord>;
  readStreamOrBuffer(storageKey: string): Promise<Buffer>;
}