import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "@/domain/errors/app-error";

const requireActorMock = vi.fn();
const getAttachmentMock = vi.fn();
const getRequestMock = vi.fn();
const readAttachmentBytesMock = vi.fn();

vi.mock("@/app/(app)/current-actor", () => ({
  requireActor: (...args: unknown[]) => requireActorMock(...args),
}));

vi.mock("@/infrastructure/container", () => ({
  container: {
    getAttachment: (...args: unknown[]) => getAttachmentMock(...args),
    getRequest: (...args: unknown[]) => getRequestMock(...args),
    readAttachmentBytes: (...args: unknown[]) => readAttachmentBytesMock(...args),
  },
}));

describe("GET /api/attachments/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireActorMock.mockResolvedValue({ id: "user-1", role: "CLIENT" });
  });

  it("responde 404 cuando el adjunto no existe", async () => {
    getAttachmentMock.mockResolvedValueOnce(null);
    const { GET } = await import("./route");

    const res = await GET(new Request("http://localhost/api/attachments/missing"), {
      params: Promise.resolve({ id: "missing" }),
    });

    expect(res.status).toBe(404);
    expect(getRequestMock).not.toHaveBeenCalled();
  });

  it("responde 404 cuando el actor no tiene acceso a la solicitud", async () => {
    getAttachmentMock.mockResolvedValueOnce({
      id: "att-1",
      requestId: "req-ajena",
      fileName: "comprobante.pdf",
      mimeType: "application/pdf",
      storageKey: "req-ajena/file.pdf",
    });
    getRequestMock.mockRejectedValueOnce(new NotFoundError("Solicitud no encontrada"));

    const { GET } = await import("./route");
    const res = await GET(new Request("http://localhost/api/attachments/att-1"), {
      params: Promise.resolve({ id: "att-1" }),
    });

    expect(res.status).toBe(404);
    expect(readAttachmentBytesMock).not.toHaveBeenCalled();
  });

  it("responde 200 y entrega los bytes con headers seguros cuando está autorizado", async () => {
    getAttachmentMock.mockResolvedValueOnce({
      id: "att-1",
      requestId: "req-1",
      fileName: "evidencia.png",
      mimeType: "image/png",
      storageKey: "req-1/file.png",
    });
    getRequestMock.mockResolvedValueOnce({ id: "req-1" });
    readAttachmentBytesMock.mockResolvedValueOnce(Buffer.from("png-bytes"));

    const { GET } = await import("./route");
    const res = await GET(new Request("http://localhost/api/attachments/att-1"), {
      params: Promise.resolve({ id: "att-1" }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("Content-Disposition")).toBe('inline; filename="evidencia.png"');
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe("png-bytes");
  });
});