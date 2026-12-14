// Proceso APARTE de la web: se arranca con `npm run worker`.
// Toma los trabajos de la cola, pide el análisis a la IA y guarda el resultado.
// Importante: dotenv va PRIMERO para que las variables existan antes de que
// se cree el contenedor (el mismo motivo por el que lo usa el seed).
import "dotenv/config";
import { container } from "@/infrastructure/container";
import { prisma } from "@/infrastructure/db/client";
import { ANALYSIS_QUEUE, getBoss } from "@/infrastructure/queue/boss";

const SWEEP_EVERY_MS = 60_000; // cada cuánto se revisa si hay solicitudes sin analizar
const STALE_AFTER_MS = 10 * 60_000; // cuánto tiempo sin analizar se considera "olvidada"

async function main() {
  const boss = await getBoss("worker");

  if (container.aiProviderNames.length === 0) {
    console.warn("[worker] AVISO: no hay ninguna clave de IA en .env; los análisis fallarán.");
  } else {
    console.log(`[worker] Proveedores de IA (en orden): ${container.aiProviderNames.join(" -> ")}`);
  }

  // Un trabajo a la vez: respeta los límites de la capa gratuita de la IA.
  await boss.work<{ requestId: string }>(ANALYSIS_QUEUE, async ([job]) => {
    const result = await container.analyzeRequest(job.data.requestId);

    if (result.outcome === "done") {
      const via = result.fallbackUsed ? `${result.provider} (RESPALDO)` : result.provider;
      console.log(`[worker] ${job.data.requestId} analizada con ${via} en ${result.latencyMs} ms`);
    } else if (result.outcome === "failed") {
      console.error(`[worker] ${job.data.requestId} falló:`, result.details.join(" | "));
    } else {
      console.log(`[worker] ${job.data.requestId} omitida (ya tomada o inexistente)`);
    }
    // Si analyzeRequest lanza un error inesperado, pg-boss reintenta el trabajo.
  });

  // ── BARRIDO: red de seguridad ──
  // Reencola las solicitudes que quedaron sin analizar (la cola estaba caída
  // al crearlas, o el worker murió a mitad de un análisis).
  async function sweep() {
    try {
      const ids = await container.requeueStaleAnalyses(new Date(Date.now() - STALE_AFTER_MS));
      for (const requestId of ids) await boss.send(ANALYSIS_QUEUE, { requestId });
      if (ids.length > 0) console.log(`[worker] Barrido: ${ids.length} solicitud(es) reencolada(s)`);
    } catch (error) {
      console.error("[worker] Error en el barrido:", error);
    }
  }
  await sweep();
  const timer = setInterval(sweep, SWEEP_EVERY_MS);

  console.log("[worker] Listo. Esperando trabajos. (Ctrl+C para detener)");

  // Apagado limpio: termina el trabajo en curso y cierra conexiones.
  async function shutdown() {
    console.log("[worker] Deteniendo...");
    clearInterval(timer);
    await boss.stop();
    await prisma.$disconnect();
    process.exit(0);
  }
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error("[worker] No pudo arrancar:", error);
  process.exit(1);
});
