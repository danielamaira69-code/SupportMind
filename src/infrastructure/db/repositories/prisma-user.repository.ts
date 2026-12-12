import type { NewUser, UserRecord, UserRepository } from "@/domain/ports/user-repository";
import { prisma } from "@/infrastructure/db/client";

// Solo pedimos las columnas necesarias a la base.
const select = {
  id: true,
  name: true,
  email: true,
  passwordHash: true,
  role: true,
  isActive: true,
} as const;

export class PrismaUserRepository implements UserRepository {
  findByEmail(email: string): Promise<UserRecord | null> {
    return prisma.user.findUnique({ where: { email }, select });
  }

  create(data: NewUser): Promise<UserRecord> {
    return prisma.user.create({ data, select });
  }
}