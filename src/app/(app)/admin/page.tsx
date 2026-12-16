import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { ForbiddenError } from "@/domain/errors/app-error";
import { container } from "@/infrastructure/container";
import { AdminWorkspace } from "@/presentation/components/features/admin/admin-workspace";
import { requireActor } from "../current-actor";
import {
  createCategoryAction,
  createDepartmentAction,
  createManagedUserAction,
  deleteCategoryAction,
  deleteDepartmentAction,
  updateManagedUserAction,
} from "./actions";

export default async function AdminPage() {
  const actor = await requireActor();

  let overview;
  try {
    overview = await container.getAdminOverview(actor);
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-cocoa-950">
          <ShieldCheck size={22} className="text-latte-500" aria-hidden="true" />
          Administración del sistema
        </h1>
        <p className="mt-1 text-sm text-cocoa-600">
          Gestión de usuarios, roles, departamentos y categorías operativas.
        </p>
      </header>

      <AdminWorkspace
        currentAdminId={actor.id}
        users={overview.users}
        departments={overview.departments}
        categories={overview.categories}
        createUserAction={createManagedUserAction}
        updateUserAction={updateManagedUserAction}
        createDepartmentAction={createDepartmentAction}
        deleteDepartmentAction={deleteDepartmentAction}
        createCategoryAction={createCategoryAction}
        deleteCategoryAction={deleteCategoryAction}
      />
    </main>
  );
}
