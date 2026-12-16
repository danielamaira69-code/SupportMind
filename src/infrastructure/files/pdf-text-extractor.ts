const MAX_EXTRACTED_CHARS = 4000;

export async function extractPdfTextForAi(buffer: Buffer): Promise<string | null> {
  try {
    const mod = await import("pdf-parse");
    const pdfParse = (mod as unknown as { default?: (data: Buffer) => Promise<{ text?: string }> })
      .default ?? (mod as unknown as (data: Buffer) => Promise<{ text?: string }>);

    const parsed = await pdfParse(buffer);
    const cleaned = (parsed.text ?? "")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleaned) return null;

    return cleaned.length > MAX_EXTRACTED_CHARS
      ? `${cleaned.slice(0, MAX_EXTRACTED_CHARS)}... [extracto recortado para ahorrar tokens]`
      : cleaned;
  } catch {
    // Si el PDF está cifrado, dañado o escaneado sin texto, no bloquea la creación de la solicitud.
    return null;
  }
}