import { describe, expect, it, vi } from "vitest";
import {
  AppError,
  EmailAlreadyInUseError,
  ForbiddenError,
} from "@/domain/errors/app-error";
import type { AdminRepository } from "@/domain/ports/admin-repository";
import type { PasswordHasher } from "@/domain/ports/password-hasher";
import {
  makeCreateDepartment,
  makeCreateManagedUser,
  makeDeleteCategory,
  makeGetAdminOverview,
  makeUpdateManagedUser,
} from "./manage-admin";

function buildRepoMock(): AdminRepository {
  return {
    getOverview: vi.fn().mockResolvedValue({ users: [], departments: [], categories: [] }),
    findUserById: vi.fn().mockResolvedValue({ id: "u-2", role: "AGENT", isActive: true }),
    findUserByEmail: vi.fn().mockResolvedValue(null),
    createUser: vi.fn().mockResolvedValue(undefined),
    updateUser: vi.fn().mockResolvedValue(undefined),
    departmentExists: vi.fn().mockResolvedValue(true),
    findDepartmentByName: vi.fn().mockResolvedValue(null),
    createDepartment: vi.fn().mockResolvedValue(undefined),
    deleteDepartmentIfUnused: vi.fn().mockResolvedValue("deleted"),
    findCategoryByName: vi.fn().mockResolvedValue(null),
    createCategory: vi.fn().mockResolvedValue(undefined),
    deleteCategoryIfUnused: vi.fn().mockResolvedValue("deleted"),
  };
}

describe("Módulo de administración", () => {
  it("rechaza acceso a usuarios que no sean ADMIN", async () => {
    const admin = buildRepoMock();
    const getOverview = makeGetAdminOverview({ admin });

    await expect(getOverview(null)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(getOverview({ id: "u-1", role: "CLIENT" })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(getOverview({ id: "u-2", role: "AGENT" })).rejects.toBeInstanceOf(ForbiddenError);
    expect(admin.getOverview).not.toHaveBeenCalled();
  });

  it("impide que un administrador se desactive o degrade su propio rol", async () => {
    const admin = buildRepoMock();
    const updateUser = makeUpdateManagedUser({ admin });

    await expect(
      updateUser(
        { id: "admin-1", role: "ADMIN" },
        { userId: "admin-1", role: "ADMIN", isActive: false, departmentId: "" },
      ),
    ).rejects.toBeInstanceOf(AppError);

    await expect(
      updateUser(
        { id: "admin-1", role: "ADMIN" },
        { userId: "admin-1", role: "AGENT", isActive: true, departmentId: "" },
      ),
    ).rejects.toBeInstanceOf(AppError);
  });

  it("crea usuarios con contraseña hasheada y bloquea correos duplicados", async () => {
    const admin = buildRepoMock();
    const hasher: PasswordHasher = {
      hash: vi.fn().mockResolvedValue("hashed-secret"),
      verify: vi.fn().mockResolvedValue(true),
    };
    const createUser = makeCreateManagedUser({ admin, hasher });

    await createUser(
      { id: "admin-1", role: "ADMIN" },
      {
        name: "Nuevo Agente",
        email: "agente@supportmind.test",
        password: "Password123",
        role: "AGENT",
        departmentId: "dept-1",
      },
    );

    expect(hasher.hash).toHaveBeenCalledWith("Password123");
    expect(admin.createUser).toHaveBeenCalledWith({
      name: "Nuevo Agente",
      email: "agente@supportmind.test",
      passwordHash: "hashed-secret",
      role: "AGENT",
      departmentId: "dept-1",
    });

    vi.mocked(admin.findUserByEmail).mockResolvedValueOnce({ id: "existing-id" });
    await expect(
      createUser(
        { id: "admin-1", role: "ADMIN" },
        {
          name: "Duplicado",
          email: "agente@supportmind.test",
          password: "Password123",
          role: "AGENT",
        },
      ),
    ).rejects.toBeInstanceOf(EmailAlreadyInUseError);
  });

  it("gestiona catálogos y evita eliminar categorías en uso", async () => {
    const admin = buildRepoMock();
    const createDept = makeCreateDepartment({ admin });
    const deleteCat = makeDeleteCategory({ admin });

    await createDept({ id: "admin-1", role: "ADMIN" }, { name: "Facturación" });
    expect(admin.createDepartment).toHaveBeenCalledWith("Facturación");

    vi.mocked(admin.deleteCategoryIfUnused).mockResolvedValueOnce("in_use");
    await expect(deleteCat({ id: "admin-1", role: "ADMIN" }, "cat-1")).rejects.toBeInstanceOf(
      AppError,
    );
  });
});
