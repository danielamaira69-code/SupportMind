"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { AppError } from "@/domain/errors/app-error";
import { container } from "@/infrastructure/container";
import { requireActor } from "../current-actor";

export type AdminActionState =
  | { status: "idle" }
  | { status: "ok"; message: string }
  | { status: "error"; message: string };

function mapAdminError(error: unknown): AdminActionState {
  if (error instanceof ZodError) {
    return { status: "error", message: error.issues[0]?.message ?? "Datos inválidos." };
  }
  if (error instanceof AppError) {
    return { status: "error", message: error.message };
  }
  throw error;
}

export async function createManagedUserAction(
  _previous: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const actor = await requireActor();

  try {
    await container.createManagedUser(actor, {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      role: String(formData.get("role") ?? "AGENT"),
      departmentId: String(formData.get("departmentId") ?? ""),
    });
  } catch (error) {
    return mapAdminError(error);
  }

  revalidatePath("/admin");
  return { status: "ok", message: "Usuario creado correctamente." };
}

export async function updateManagedUserAction(
  _previous: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const actor = await requireActor();

  try {
    await container.updateManagedUser(actor, {
      userId: String(formData.get("userId") ?? ""),
      role: String(formData.get("role") ?? ""),
      isActive: formData.get("isActive") === "true",
      departmentId: String(formData.get("departmentId") ?? ""),
    });
  } catch (error) {
    return mapAdminError(error);
  }

  revalidatePath("/admin");
  return { status: "ok", message: "Usuario actualizado." };
}

export async function createDepartmentAction(
  _previous: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const actor = await requireActor();

  try {
    await container.createDepartment(actor, {
      name: String(formData.get("name") ?? ""),
    });
  } catch (error) {
    return mapAdminError(error);
  }

  revalidatePath("/admin");
  return { status: "ok", message: "Departamento creado." };
}

export async function deleteDepartmentAction(
  _previous: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const actor = await requireActor();
  const id = String(formData.get("id") ?? "");

  try {
    await container.deleteDepartment(actor, id);
  } catch (error) {
    return mapAdminError(error);
  }

  revalidatePath("/admin");
  return { status: "ok", message: "Departamento eliminado." };
}

export async function createCategoryAction(
  _previous: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const actor = await requireActor();

  try {
    await container.createCategory(actor, {
      name: String(formData.get("name") ?? ""),
    });
  } catch (error) {
    return mapAdminError(error);
  }

  revalidatePath("/admin");
  return { status: "ok", message: "Categoría creada." };
}

export async function deleteCategoryAction(
  _previous: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const actor = await requireActor();
  const id = String(formData.get("id") ?? "");

  try {
    await container.deleteCategory(actor, id);
  } catch (error) {
    return mapAdminError(error);
  }

  revalidatePath("/admin");
  return { status: "ok", message: "Categoría eliminada." };
}
