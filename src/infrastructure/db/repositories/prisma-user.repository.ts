import type {
  AgentSummary,
  NewUser,
  UserRecord,
  UserRepository,
} from "@/domain/ports/user-repository";
import { prisma } from "@/infrastructure/db/client";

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

  // El filtro de rol y estado se aplica en la base, y solo sale id y nombre.
  findActiveAgent(id: string): Promise<AgentSummary | null> {
    return prisma.user.findFirst({
      where: { id, role: "AGENT", isActive: true },
      select: { id: true, name: true },
    });
  }

  listActiveAgents(): Promise<AgentSummary[]> {
    return prisma.user.findMany({
      where: { role: "AGENT", isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    });
  }
}