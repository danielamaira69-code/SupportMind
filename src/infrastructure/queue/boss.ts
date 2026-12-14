import { PgBoss } from "pg-boss";
import { getEnv } from "@/infrastructure/config/env";

// Nombre de la cola de análisis de IA.
export const ANALYSIS_QUEUE = "analyze-request";

// pg-boss guarda sus trabajos en el mismo PostgreSQL (esquema "pgboss"):
// no hace falta Redis ni otro servicio.
type Role = "web" | "worker";

// Una sola instancia por proceso. En desarrollo Next.js recarga módulos,
// así que se guarda en globalThis (igual que el cliente de Prisma).
const globalForBoss = globalThis as unknown as { bossPromise?: Promise<PgBoss> };

// DATABASE_URL trae "?schema=public", un parámetro de Prisma que PostgreSQL
// no entiende: se quita antes de dárselo a pg-boss.
function connectionString(): string {
  const url = new URL(getEnv().DATABASE_URL);
  url.searchParams.delete("schema");
  return url.toString();
}

async function startBoss(role: Role): Promise<PgBoss> {
  const boss = new PgBoss({
    connectionString: connectionString(),
    // La web solo ENCOLA. El mantenimiento de la cola (supervisión, tareas
    // programadas) lo hace únicamente el worker.
    supervise: role === "worker",
    schedule: role === "worker",
  });
  boss.on("error", (error) => console.error("[pg-boss]", error));
  await boss.start();

  // Reintentos: 3, con espera creciente. "expireInSeconds" vence un trabajo
  // atascado (por ejemplo un worker que murió a mitad).
  const queueOptions = { retryLimit: 3, retryDelay: 30, retryBackoff: true, expireInSeconds: 300 };
  if (!(await boss.getQueue(ANALYSIS_QUEUE))) {
    try {
      await boss.createQueue(ANALYSIS_QUEUE, queueOptions);
    } catch (error) {
      // Si la web y el worker arrancan a la vez, uno puede ganar la carrera.
      if (!(await boss.getQueue(ANALYSIS_QUEUE))) throw error;
    }
  }
  return boss;
}

export function getBoss(role: Role = "web"): Promise<PgBoss> {
  if (!globalForBoss.bossPromise) {
    globalForBoss.bossPromise = startBoss(role).catch((error) => {
      // Si falla el arranque, se permite reintentar en la siguiente llamada.
      globalForBoss.bossPromise = undefined;
      throw error;
    });
  }
  return globalForBoss.bossPromise;
}
