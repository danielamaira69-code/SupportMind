import type {
  NewResetToken,
  PasswordResetRepository,
} from "@/domain/ports/password-reset-repository";
import { prisma } from "@/infrastructure/db/client";

export class PrismaPasswordResetRepository implements PasswordResetRepository {
  async create(data: NewResetToken): Promise<void> {
    // Una sola transacción: se anulan los enlaces anteriores y se crea el
    // nuevo, así cada usuario tiene como máximo UN enlace vigente.
    await prisma.$transaction([
      prisma.passwordResetToken.updateMany({
        where: { userId: data.userId, usedAt: null },
        data: { usedAt: new Date() },
      }),
      prisma.passwordResetToken.create({ data }),
    ]);
  }

  async isValid(tokenHash: string, now: Date): Promise<boolean> {
    const count = await prisma.passwordResetToken.count({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: now },
        user: { isActive: true },
      },
    });
    return count === 1;
  }

  async consumeAndSetPassword(
    tokenHash: string,
    newPasswordHash: string,
    now: Date,
  ): Promise<boolean> {
    return prisma.$transaction(async (tx) => {
      // "Reclamar" el token es un UPDATE condicionado (usedAt = null): si dos
      // peticiones llegan a la vez, solo una obtiene count = 1.
      const claimed = await tx.passwordResetToken.updateMany({
        where: { tokenHash, usedAt: null, expiresAt: { gt: now }, user: { isActive: true } },
        data: { usedAt: now },
      });
      if (claimed.count !== 1) return false;

      const token = await tx.passwordResetToken.findUniqueOrThrow({
        where: { tokenHash },
        select: { userId: true },
      });
      await tx.user.update({
        where: { id: token.userId },
        data: { passwordHash: newPasswordHash },
      });
      return true;
    });
  }
}
