import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/client";
import { getEnv } from "@/infrastructure/config/env";

// En desarrollo, Next.js recarga módulos constantemente.
// Sin precaución, cada recarga abriría una conexión nueva a PostgreSQL.
// globalThis sobrevive a las recargas: guardamos ahí la única instancia.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  // Prisma 7 necesita un "driver adapter" para conectarse.
  // La URL sale de getEnv(), que ya la validó con Zod.
  const adapter = new PrismaPg({ connectionString: getEnv().DATABASE_URL });
  return new PrismaClient({ adapter });
}

// "??" = usa la instancia guardada si existe; si no, crea una.
export const prisma = globalForPrisma.prisma ?? createClient();

// Solo se cachea en desarrollo; en producción el módulo se carga una vez.
if (getEnv().NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}