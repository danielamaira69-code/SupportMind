import { describe, expect, it, vi } from "vitest";
import { ForbiddenError } from "@/domain/errors/app-error";
import { MAX_ATTACHMENTS_PER_REQUEST } from "@/domain/ports/attachment-storage";
import { makeCreateRequest } from "./create-request";

function makeSampleFile(overrides: Partial<{
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  buffer: Buffer;
}> = {}) {
  return {
    fileName: overrides.fileName ?? "archivo.png",
    mimeType: overrides.mimeType ?? "image/png",
    sizeBytes: overrides.sizeBytes ?? 120,
    buffer: overrides.buffer ?? Buffer.from("contenido"),
  };
}

describe("makeCreateRequest", () => {
  it("rechaza usuarios que no sean CLIENT con ForbiddenError", async () => {
    const createRequest = makeCreateRequest({
      requests: { create: vi.fn() } as never,
      queue: { enqueueAnalysis: vi.fn() } as never,
    });

    await expect(
      createRequest(
        { id: "agent-1", role: "AGENT" },
        { title: "Problema", description: "Detalle suficiente de la solicitud." },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("rechaza superar el límite máximo de adjuntos sin crear la solicitud", async () => {
    const createMock = vi.fn();
    const createRequest = makeCreateRequest({
      requests: { create: createMock } as never,
      queue: { enqueueAnalysis: vi.fn() } as never,
    });

    const tooManyFiles = Array.from({ length: MAX_ATTACHMENTS_PER_REQUEST + 1 }, (_, i) =>
      makeSampleFile({ fileName: `f-${i}.png` }),
    );

    await expect(
      createRequest(
        { id: "client-1", role: "CLIENT" },
        { title: "Muchos adjuntos", description: "Intentando subir más del límite permitido." },
        tooManyFiles,
      ),
    ).rejects.toThrow(String(MAX_ATTACHMENTS_PER_REQUEST));

    expect(createMock).not.toHaveBeenCalled();
  });

  it("extrae texto solo en PDF, guarda adjuntos y encola el análisis", async () => {
    const createMock = vi.fn().mockResolvedValue({ id: "req-100" });
    const saveForRequestMock = vi.fn().mockResolvedValue({});
    const extractPdfTextMock = vi.fn().mockResolvedValue("Texto extraído del PDF");
    const enqueueAnalysisMock = vi.fn().mockResolvedValue(undefined);

    const createRequest = makeCreateRequest({
      requests: { create: createMock } as never,
      queue: { enqueueAnalysis: enqueueAnalysisMock } as never,
      attachments: { saveForRequest: saveForRequestMock } as never,
      extractPdfText: extractPdfTextMock,
    });

    const pdfFile = makeSampleFile({
      fileName: "factura.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF"),
    });
    const pngFile = makeSampleFile({
      fileName: "captura.png",
      mimeType: "image/png",
      buffer: Buffer.from("PNG"),
    });

    const result = await createRequest(
      { id: "client-1", role: "CLIENT" },
      { title: "Cobro pendiente", description: "Adjunto comprobante y captura de pantalla." },
      [pdfFile, pngFile],
    );

    expect(result).toEqual({ id: "req-100" });
    expect(extractPdfTextMock).toHaveBeenCalledTimes(1);
    expect(extractPdfTextMock).toHaveBeenCalledWith(pdfFile.buffer);
    expect(saveForRequestMock).toHaveBeenNthCalledWith(
      1,
      "req-100",
      pdfFile,
      "Texto extraído del PDF",
    );
    expect(saveForRequestMock).toHaveBeenNthCalledWith(2, "req-100", pngFile, null);
    expect(enqueueAnalysisMock).toHaveBeenCalledWith("req-100");
  });

  it("no falla si enqueueAnalysis lanza error", async () => {
    const createRequest = makeCreateRequest({
      requests: { create: vi.fn().mockResolvedValue({ id: "req-200" }) } as never,
      queue: { enqueueAnalysis: vi.fn().mockRejectedValue(new Error("queue down")) } as never,
    });

    await expect(
      createRequest(
        { id: "client-1", role: "CLIENT" },
        { title: "Solicitud sin cola", description: "Debe crearse aunque la cola falle." },
      ),
    ).resolves.toEqual({ id: "req-200" });
  });
});