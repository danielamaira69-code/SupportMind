import type { Role } from "@/domain/enums/role";
import type {
  AdminOverviewSnapshot,
  AdminRepository,
  CreateManagedUserData,
  UpdateManagedUserData,
} from "@/domain/ports/admin-repository";
import { prisma } from "@/infrastructure/db/client";

export class PrismaAdminRepository implements AdminRepository {
  async getOverview(): Promise<AdminOverviewSnapshot> {
    const [users, departments, categories] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          departmentId: true,
          department: { select: { name: true } },
          createdAt: true,
          _count: {
            select: {
              requestsAssigned: { where: { deletedAt: null } },
              requestsCreated: { where: { deletedAt: null } },
            },
          },
        },
        orderBy: [{ role: "asc" }, { name: "asc" }],
      }),
      prisma.department.findMany({
        select: {
          id: true,
          name: true,
          createdAt: true,
          _count: {
            select: {
              users: true,
              requests: { where: { deletedAt: null } },
            },
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma.category.findMany({
        select: {
          id: true,
          name: true,
          createdAt: true,
          _count: {
            select: {
              requests: { where: { deletedAt: null } },
            },
          },
        },
        orderBy: { name: "asc" },
      }),
    ]);

    return {
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isActive: u.isActive,
        departmentId: u.departmentId,
        departmentName: u.department?.name ?? null,
        createdAt: u.createdAt,
        assignedRequestsCount: u._count.requestsAssigned,
        createdRequestsCount: u._count.requestsCreated,
      })),
      departments: departments.map((d) => ({
        id: d.id,
        name: d.name,
        usersCount: d._count.users,
        requestsCount: d._count.requests,
        createdAt: d.createdAt,
      })),
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        requestsCount: c._count.requests,
        createdAt: c.createdAt,
      })),
    };
  }

  findUserById(id: string): Promise<{ id: string; role: Role; isActive: boolean } | null> {
    return prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, isActive: true },
    });
  }

  findUserByEmail(email: string): Promise<{ id: string } | null> {
    return prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
  }

  async createUser(data: CreateManagedUserData): Promise<void> {
    await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role,
        departmentId: data.departmentId,
        isActive: true,
      },
    });
  }

  async updateUser(id: string, data: UpdateManagedUserData): Promise<void> {
    await prisma.user.update({
      where: { id },
      data: {
        ...(data.role !== undefined && { role: data.role }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.departmentId !== undefined && { departmentId: data.departmentId }),
      },
    });
  }

  async departmentExists(id: string): Promise<boolean> {
    const found = await prisma.department.findUnique({ where: { id }, select: { id: true } });
    return found !== null;
  }

  findDepartmentByName(name: string): Promise<{ id: string } | null> {
    return prisma.department.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });
  }

  async createDepartment(name: string): Promise<void> {
    await prisma.department.create({ data: { name } });
  }

  async deleteDepartmentIfUnused(id: string): Promise<"deleted" | "not_found" | "in_use"> {
    const dept = await prisma.department.findUnique({
      where: { id },
      select: {
        id: true,
        _count: { select: { requests: true } },
      },
    });
    if (!dept) return "not_found";
    if (dept._count.requests > 0) return "in_use";

    await prisma.department.delete({ where: { id } });
    return "deleted";
  }

  findCategoryByName(name: string): Promise<{ id: string } | null> {
    return prisma.category.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });
  }

  async createCategory(name: string): Promise<void> {
    await prisma.category.create({ data: { name } });
  }

  async deleteCategoryIfUnused(id: string): Promise<"deleted" | "not_found" | "in_use"> {
    const category = await prisma.category.findUnique({
      where: { id },
      select: {
        id: true,
        _count: { select: { requests: true } },
      },
    });
    if (!category) return "not_found";
    if (category._count.requests > 0) return "in_use";

    await prisma.category.delete({ where: { id } });
    return "deleted";
  }
}
