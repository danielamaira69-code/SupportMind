import {
  AppError,
  EmailAlreadyInUseError,
  ForbiddenError,
  NotFoundError,
} from "@/domain/errors/app-error";
import type {
  AdminOverviewSnapshot,
  AdminRepository,
} from "@/domain/ports/admin-repository";
import type { PasswordHasher } from "@/domain/ports/password-hasher";
import type { Actor } from "@/domain/rules/request-access";
import {
  catalogNameSchema,
  createManagedUserSchema,
  updateManagedUserSchema,
} from "./schemas";

function requireAdmin(actor: Actor | null): Actor {
  if (!actor || actor.role !== "ADMIN") {
    throw new ForbiddenError();
  }
  return actor;
}

export function makeGetAdminOverview({ admin }: { admin: AdminRepository }) {
  return async function getAdminOverview(actor: Actor | null): Promise<AdminOverviewSnapshot> {
    requireAdmin(actor);
    return admin.getOverview();
  };
}

export function makeCreateManagedUser({
  admin,
  hasher,
}: {
  admin: AdminRepository;
  hasher: PasswordHasher;
}) {
  return async function createManagedUser(actor: Actor | null, rawInput: unknown): Promise<void> {
    requireAdmin(actor);
    const input = createManagedUserSchema.parse(rawInput);

    const existing = await admin.findUserByEmail(input.email);
    if (existing) {
      throw new EmailAlreadyInUseError();
    }

    if (input.departmentId) {
      const deptExists = await admin.departmentExists(input.departmentId);
      if (!deptExists) {
        throw new AppError("El departamento seleccionado no existe.");
      }
    }

    const passwordHash = await hasher.hash(input.password);
    await admin.createUser({
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
      departmentId: input.departmentId,
    });
  };
}

export function makeUpdateManagedUser({ admin }: { admin: AdminRepository }) {
  return async function updateManagedUser(actor: Actor | null, rawInput: unknown): Promise<void> {
    const currentAdmin = requireAdmin(actor);
    const input = updateManagedUserSchema.parse(rawInput);

    if (input.userId === currentAdmin.id) {
      if (!input.isActive) {
        throw new AppError("No puedes desactivar tu propia cuenta de administrador.");
      }
      if (input.role !== "ADMIN") {
        throw new AppError("No puedes cambiar tu propio rol de administrador.");
      }
    }

    const target = await admin.findUserById(input.userId);
    if (!target) {
      throw new NotFoundError();
    }

    if (input.departmentId) {
      const deptExists = await admin.departmentExists(input.departmentId);
      if (!deptExists) {
        throw new AppError("El departamento seleccionado no existe.");
      }
    }

    await admin.updateUser(input.userId, {
      role: input.role,
      isActive: input.isActive,
      departmentId: input.departmentId,
    });
  };
}

export function makeCreateDepartment({ admin }: { admin: AdminRepository }) {
  return async function createDepartment(actor: Actor | null, rawInput: unknown): Promise<void> {
    requireAdmin(actor);
    const { name } = catalogNameSchema.parse(rawInput);

    const existing = await admin.findDepartmentByName(name);
    if (existing) {
      throw new AppError("Ya existe un departamento con ese nombre.");
    }

    await admin.createDepartment(name);
  };
}

export function makeDeleteDepartment({ admin }: { admin: AdminRepository }) {
  return async function deleteDepartment(actor: Actor | null, departmentId: string): Promise<void> {
    requireAdmin(actor);
    const outcome = await admin.deleteDepartmentIfUnused(departmentId);
    if (outcome === "not_found") {
      throw new NotFoundError();
    }
    if (outcome === "in_use") {
      throw new AppError(
        "No se puede eliminar un departamento que tiene solicitudes asociadas.",
      );
    }
  };
}

export function makeCreateCategory({ admin }: { admin: AdminRepository }) {
  return async function createCategory(actor: Actor | null, rawInput: unknown): Promise<void> {
    requireAdmin(actor);
    const { name } = catalogNameSchema.parse(rawInput);

    const existing = await admin.findCategoryByName(name);
    if (existing) {
      throw new AppError("Ya existe una categoría con ese nombre.");
    }

    await admin.createCategory(name);
  };
}

export function makeDeleteCategory({ admin }: { admin: AdminRepository }) {
  return async function deleteCategory(actor: Actor | null, categoryId: string): Promise<void> {
    requireAdmin(actor);
    const outcome = await admin.deleteCategoryIfUnused(categoryId);
    if (outcome === "not_found") {
      throw new NotFoundError();
    }
    if (outcome === "in_use") {
      throw new AppError(
        "No se puede eliminar una categoría que tiene solicitudes asociadas.",
      );
    }
  };
}
