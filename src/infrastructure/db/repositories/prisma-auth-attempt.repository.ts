import type { AuthAttemptKind } from "@/domain/enums/auth";
import type { AuthAttemptRepository } from "@/domain/ports/auth-attempt-repository";
import { prisma } from "@/infrastructure/db/client";

const RETENTION_MS = 24 * 60 * 60 * 1000; // los intentos viejos no sirven: se purgan

export class PrismaAuthAttemptRepository implements AuthAttemptRepository {
  async record(kind: AuthAttemptKind, identifiers: string[]): Promise<void> {
    await prisma.authAttempt.createMany({
      data: identifiers.map((identifier) => ({ kind, identifier })),
    });
    // Limpieza oportunista: evita que la tabla crezca sin necesidad de un
    // trabajo programado aparte.
    await prisma.authAttempt.deleteMany({
      where: { createdAt: { lt: new Date(Date.now() - RETENTION_MS) } },
    });
  }

  countSince(kind: AuthAttemptKind, identifier: string, since: Date): Promise<number> {
    return prisma.authAttempt.count({
      where: { kind, identifier, createdAt: { gte: since } },
    });
  }

  async clear(kind: AuthAttemptKind, identifier: string): Promise<void> {
    await prisma.authAttempt.deleteMany({ where: { kind, identifier } });
  }
}
