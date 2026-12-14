// Diagnóstico de las claves de IA: `npm run ai:check`
// Prueba CADA proveedor por separado con una solicitud de ejemplo y dice si
// responde y si su respuesta cumple el esquema. Sirve para comprobar la clave
// y el nombre del modelo ANTES de depender de ellos.
import "dotenv/config";
import { aiAnalysisSchema } from "@/application/ai/analysis-schema";
import { buildAnalysisPrompt } from "@/application/ai/analysis-prompt";
import { extractJsonObject } from "@/application/ai/extract-json";
import { container } from "@/infrastructure/container";
import { prisma } from "@/infrastructure/db/client";

async function main() {
  if (container.aiProviders.length === 0) {
    console.log("No hay ninguna clave en .env (GEMINI_API_KEY / GROQ_API_KEY).");
    return;
  }

  const prompt = buildAnalysisPrompt({
    title: "No puedo entrar a mi cuenta",
    description:
      "Desde ayer no logro iniciar sesión, me dice contraseña incorrecta. Mi correo es prueba@correo.com y mi teléfono 300 123 4567. Es urgente, necesito facturar hoy.",
    catalog: await container.getAnalysisCatalog(),
  });

  for (const provider of container.aiProviders) {
    const startedAt = Date.now();
    try {
      const raw = await provider.generate(prompt, AbortSignal.timeout(30_000));
      const analysis = aiAnalysisSchema.parse(extractJsonObject(raw.text));
      console.log(`✔ ${provider.name} (${raw.model}) OK en ${Date.now() - startedAt} ms`);
      console.log(`   categoría: ${analysis.category} | prioridad: ${analysis.priority} | depto: ${analysis.department}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.log(`✘ ${provider.name} FALLÓ: ${message.slice(0, 300)}`);
    }
  }
}

main()
  .catch((error) => console.error("Error:", error))
  .finally(() => prisma.$disconnect());
