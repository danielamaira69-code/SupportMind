import { describe, expect, it, vi, beforeEach } from "vitest";

const pdfParseMock = vi.fn();

vi.mock("pdf-parse", () => ({
  default: pdfParseMock,
}));

describe("extractPdfTextForAi", () => {
  beforeEach(() => {
    pdfParseMock.mockReset();
  });

  it("normaliza espacios y conserva textos dentro de 4000 caracteres", async () => {
    pdfParseMock.mockResolvedValueOnce({ text: "  Factura   #104\n\nMonto:   $120.000  " });
    const { extractPdfTextForAi } = await import("./pdf-text-extractor");

    const result = await extractPdfTextForAi(Buffer.from("%PDF-1.4"));
    expect(result).toBe("Factura #104 Monto: $120.000");
  });

  it("recorta textos que superan 4000 caracteres para evitar inflar tokens", async () => {
    pdfParseMock.mockResolvedValueOnce({ text: "a".repeat(4500) });
    const { extractPdfTextForAi } = await import("./pdf-text-extractor");

    const result = await extractPdfTextForAi(Buffer.from("%PDF-1.4"));
    expect(result).toBe(`${"a".repeat(4000)}... [extracto recortado para ahorrar tokens]`);
  });

  it("retorna null si el PDF no tiene texto o si pdf-parse falla", async () => {
    pdfParseMock.mockResolvedValueOnce({ text: "   \n  " });
    const { extractPdfTextForAi } = await import("./pdf-text-extractor");

    await expect(extractPdfTextForAi(Buffer.from("%PDF-1.4"))).resolves.toBeNull();

    pdfParseMock.mockRejectedValueOnce(new Error("corrupt pdf"));
    await expect(extractPdfTextForAi(Buffer.from("invalid"))).resolves.toBeNull();
  });
});