import { describe, expect, it, vi } from "vitest";

vi.mock("@/infrastructure/db/client", () => ({
  prisma: {
    requestAttachment: {
      create: vi.fn(),
    },
  },
}));

import { validateAttachmentFile } from "./local-attachment-storage";

describe("validateAttachmentFile", () => {
  it("acepta PDF, PNG, JPEG y WEBP dentro del límite de 5 MB", () => {
    const validTypes = ["application/pdf", "image/png", "image/jpeg", "image/webp"];

    for (const mimeType of validTypes) {
      expect(() =>
        validateAttachmentFile({
          fileName: "evidencia",
          mimeType,
          sizeBytes: 1024,
          buffer: Buffer.from("ok"),
        }),
      ).not.toThrow();
    }
  });

  it("rechaza archivos vacíos", () => {
    expect(() =>
      validateAttachmentFile({
        fileName: "vacio.pdf",
        mimeType: "application/pdf",
        sizeBytes: 0,
        buffer: Buffer.alloc(0),
      }),
    ).toThrow(/vacío/i);
  });

  it("rechaza archivos que superan 5 MB", () => {
    expect(() =>
      validateAttachmentFile({
        fileName: "pesado.png",
        mimeType: "image/png",
        sizeBytes: 5 * 1024 * 1024 + 1,
        buffer: Buffer.from("x"),
      }),
    ).toThrow(/5 MB/i);
  });

  it("rechaza tipos MIME no permitidos", () => {
    expect(() =>
      validateAttachmentFile({
        fileName: "script.txt",
        mimeType: "text/plain",
        sizeBytes: 100,
        buffer: Buffer.from("hola"),
      }),
    ).toThrow(/no permitido/i);
  });
});