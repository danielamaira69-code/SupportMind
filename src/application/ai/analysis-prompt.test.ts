import { describe, expect, it } from "vitest";
import { buildAnalysisPrompt } from "./analysis-prompt";

const catalog = {
  categories: ["Facturación", "Soporte Técnico", "Cuenta"],
  departments: ["Finanzas", "Ingeniería", "Atención al Cliente"],
};

describe("buildAnalysisPrompt", () => {
  it("incluye categorías, departamentos y datos de la solicitud sin bloque de adjuntos si no hay extracto", () => {
    const prompt = buildAnalysisPrompt({
      title: "Cobro duplicado en tarjeta",
      description: "Me cobraron dos veces la mensualidad de este mes.",
      attachmentExcerpt: null,
      catalog,
    });

    expect(prompt.system).toContain("recommendation");
    expect(prompt.user).toContain("Facturación | Soporte Técnico | Cuenta");
    expect(prompt.user).toContain("Finanzas | Ingeniería | Atención al Cliente");
    expect(prompt.user).toContain("Cobro duplicado en tarjeta");
    expect(prompt.user).not.toContain("<extracto_adjuntos>");
  });

  it("enmascara datos sensibles (PII) en título, descripción y extracto de adjuntos", () => {
    const prompt = buildAnalysisPrompt({
      title: "Error de acceso para cliente@empresa.com",
      description: "Llamar al +57 300 123 4567 o escribir a soporte@empresa.com",
      attachmentExcerpt: "Factura enviada a usuario@correo.com con teléfono 3109876543",
      catalog,
    });

    expect(prompt.user).not.toContain("cliente@empresa.com");
    expect(prompt.user).not.toContain("soporte@empresa.com");
    expect(prompt.user).not.toContain("usuario@correo.com");
    expect(prompt.user).toContain("<extracto_adjuntos>");
    expect(prompt.user).toContain("</extracto_adjuntos>");
  });

  it("recorta attachmentExcerpt a 4000 caracteres", () => {
    const longExcerpt = "x".repeat(4800);
    const prompt = buildAnalysisPrompt({
      title: "Adjunto extenso",
      description: "Revisar PDF adjunto.",
      attachmentExcerpt: longExcerpt,
      catalog,
    });

    const match = prompt.user.match(/<extracto_adjuntos>\n([\s\S]*?)\n<\/extracto_adjuntos>/);
    expect(match).not.toBeNull();
    expect(match![1].length).toBe(4000);
  });
});