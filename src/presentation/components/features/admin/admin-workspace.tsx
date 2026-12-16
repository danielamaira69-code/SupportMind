"use client";

import { useActionState } from "react";
import type {
  AdminCategoryItem,
  AdminDepartmentItem,
  AdminUserItem,
} from "@/domain/ports/admin-repository";
import { ROLES, type Role } from "@/domain/enums/role";
import type { AdminActionState } from "@/app/(app)/admin/actions";

const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrador",
  AGENT: "Agente",
  CLIENT: "Cliente",
};

type Props = {
  currentAdminId: string;
  users: AdminUserItem[];
  departments: AdminDepartmentItem[];
  categories: AdminCategoryItem[];
  createUserAction: (prev: AdminActionState, formData: FormData) => Promise<AdminActionState>;
  updateUserAction: (prev: AdminActionState, formData: FormData) => Promise<AdminActionState>;
  createDepartmentAction: (prev: AdminActionState, formData: FormData) => Promise<AdminActionState>;
  deleteDepartmentAction: (prev: AdminActionState, formData: FormData) => Promise<AdminActionState>;
  createCategoryAction: (prev: AdminActionState, formData: FormData) => Promise<AdminActionState>;
  deleteCategoryAction: (prev: AdminActionState, formData: FormData) => Promise<AdminActionState>;
};

const CARD =
  "rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-5 shadow-[var(--shadow-card)]";

const INPUT =
  "w-full rounded-md border border-beige-300 bg-white px-3 py-1.5 text-sm text-cocoa-900 focus:border-latte-500 focus:outline-none";

function StatusBanner({ state }: { state: AdminActionState }) {
  if (state.status === "idle") return null;
  const tone =
    state.status === "ok"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : "border-red-200 bg-red-50 text-red-900";
  return (
    <p role="status" className={`mt-3 rounded-md border px-3 py-2 text-xs font-medium ${tone}`}>
      {state.message}
    </p>
  );
}

function UserRowForm({
  user,
  isSelf,
  departments,
  updateUserAction,
}: {
  user: AdminUserItem;
  isSelf: boolean;
  departments: AdminDepartmentItem[];
  updateUserAction: (prev: AdminActionState, formData: FormData) => Promise<AdminActionState>;
}) {
  const [state, formAction, pending] = useActionState(updateUserAction, { status: "idle" });

  return (
    <tr className="align-top">
      <td className="py-3 pr-4">
        <p className="font-medium text-cocoa-950">{user.name}</p>
        <p className="text-xs text-cocoa-600">{user.email}</p>
        <p className="mt-1 text-[11px] text-cocoa-500">
          {user.assignedRequestsCount} asignadas · {user.createdRequestsCount} creadas
        </p>
        <StatusBanner state={state} />
      </td>
      <td colSpan={4} className="py-3">
        <form action={formAction} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="userId" value={user.id} />

          <select
            name="role"
            defaultValue={user.role}
            disabled={isSelf}
            aria-label={`Rol de ${user.name}`}
            className="rounded-md border border-beige-300 bg-white px-2.5 py-1.5 text-xs text-cocoa-900 disabled:opacity-60"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
          {isSelf && <input type="hidden" name="role" value={user.role} />}

          <select
            name="departmentId"
            defaultValue={user.departmentId ?? ""}
            aria-label={`Departamento de ${user.name}`}
            className="rounded-md border border-beige-300 bg-white px-2.5 py-1.5 text-xs text-cocoa-900"
          >
            <option value="">Sin departamento</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            name="isActive"
            defaultValue={user.isActive ? "true" : "false"}
            disabled={isSelf}
            aria-label={`Estado de ${user.name}`}
            className="rounded-md border border-beige-300 bg-white px-2.5 py-1.5 text-xs text-cocoa-900 disabled:opacity-60"
          >
            <option value="true">Activo</option>
            <option value="false">Inactivo</option>
          </select>
          {isSelf && <input type="hidden" name="isActive" value="true" />}

          <button
            type="submit"
            disabled={pending}
            className="rounded-md border border-[#c8b9a6] bg-white px-3 py-1.5 text-xs font-semibold text-[#2c1d14] hover:bg-[#f4efe8] disabled:opacity-50"
          >
            {pending ? "Guardando…" : "Guardar"}
          </button>
        </form>
      </td>
    </tr>
  );
}

export function AdminWorkspace({
  currentAdminId,
  users,
  departments,
  categories,
  createUserAction,
  updateUserAction,
  createDepartmentAction,
  deleteDepartmentAction,
  createCategoryAction,
  deleteCategoryAction,
}: Props) {
  const [createUserState, createUserFormAction, creatingUser] = useActionState(
    createUserAction,
    { status: "idle" },
  );
  const [deptCreateState, deptCreateFormAction, creatingDept] = useActionState(
    createDepartmentAction,
    { status: "idle" },
  );
  const [deptDeleteState, deptDeleteFormAction] = useActionState(deleteDepartmentAction, {
    status: "idle",
  });
  const [catCreateState, catCreateFormAction, creatingCat] = useActionState(
    createCategoryAction,
    { status: "idle" },
  );
  const [catDeleteState, catDeleteFormAction] = useActionState(deleteCategoryAction, {
    status: "idle",
  });

  return (
    <div className="mt-6 space-y-8">
      {/* Crear usuario */}
      <section className={CARD} aria-labelledby="new-user-heading">
        <h2 id="new-user-heading" className="text-lg font-semibold text-cocoa-950">
          Registrar usuario
        </h2>
        <p className="mt-1 text-xs text-cocoa-600">
          Crea cuentas para agentes, administradores o clientes y asígnalas a un departamento.
        </p>

        <form action={createUserFormAction} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input name="name" required placeholder="Nombre completo" className={INPUT} />
          <input name="email" type="email" required placeholder="correo@empresa.com" className={INPUT} />
          <input
            name="password"
            type="password"
            required
            minLength={8}
            placeholder="Contraseña (mín. 8)"
            className={INPUT}
          />
          <select name="role" defaultValue="AGENT" className={INPUT}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
          <select name="departmentId" defaultValue="" className={INPUT}>
            <option value="">Sin departamento</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <div className="sm:col-span-2 lg:col-span-5">
            <button
              type="submit"
              disabled={creatingUser}
              className="rounded-md bg-[#2c1d14] px-4 py-2 text-xs font-semibold text-[#fffdf9] hover:bg-[#3f2a1d] disabled:opacity-50"
            >
              {creatingUser ? "Registrando…" : "Crear usuario"}
            </button>
            <StatusBanner state={createUserState} />
          </div>
        </form>
      </section>

      {/* Listado de usuarios */}
      <section className={CARD} aria-labelledby="users-list-heading">
        <h2 id="users-list-heading" className="text-lg font-semibold text-cocoa-950">
          Usuarios del sistema ({users.length})
        </h2>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-beige-200 text-xs uppercase text-cocoa-500">
                <th className="py-2 pr-4">Usuario</th>
                <th className="py-2">Rol, departamento y estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige-200">
              {users.map((user) => (
                <UserRowForm
                  key={user.id}
                  user={user}
                  isSelf={user.id === currentAdminId}
                  departments={departments}
                  updateUserAction={updateUserAction}
                />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Catálogos: Departamentos y Categorías */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className={CARD} aria-labelledby="departments-heading">
          <h2 id="departments-heading" className="text-lg font-semibold text-cocoa-950">
            Departamentos ({departments.length})
          </h2>
          <p className="mt-1 text-xs text-cocoa-600">
            Usados por agentes y por el clasificador automático de IA.
          </p>

          <form action={deptCreateFormAction} className="mt-4 flex gap-2">
            <input
              name="name"
              required
              placeholder="Nuevo departamento"
              className={INPUT}
            />
            <button
              type="submit"
              disabled={creatingDept}
              className="shrink-0 rounded-md bg-[#2c1d14] px-3 py-1.5 text-xs font-semibold text-[#fffdf9] hover:bg-[#3f2a1d] disabled:opacity-50"
            >
              {creatingDept ? "Agregando…" : "Agregar"}
            </button>
          </form>
          <StatusBanner state={deptCreateState} />
          <StatusBanner state={deptDeleteState} />

          <ul className="mt-4 divide-y divide-beige-200 text-sm">
            {departments.map((dept) => (
              <li key={dept.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="font-medium text-cocoa-900">{dept.name}</p>
                  <p className="text-xs text-cocoa-500">
                    {dept.usersCount} usuarios · {dept.requestsCount} solicitudes
                  </p>
                </div>
                <form action={deptDeleteFormAction}>
                  <input type="hidden" name="id" value={dept.id} />
                  <button
                    type="submit"
                    disabled={dept.requestsCount > 0}
                    title={
                      dept.requestsCount > 0
                        ? "Tiene solicitudes asociadas"
                        : "Eliminar departamento"
                    }
                    className="rounded border border-beige-300 bg-white px-2.5 py-1 text-xs text-cocoa-800 hover:bg-cocoa-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Eliminar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>

        <section className={CARD} aria-labelledby="categories-heading">
          <h2 id="categories-heading" className="text-lg font-semibold text-cocoa-950">
            Categorías ({categories.length})
          </h2>
          <p className="mt-1 text-xs text-cocoa-600">
            Catálogo disponible para clasificación de solicitudes y análisis de IA.
          </p>

          <form action={catCreateFormAction} className="mt-4 flex gap-2">
            <input
              name="name"
              required
              placeholder="Nueva categoría"
              className={INPUT}
            />
            <button
              type="submit"
              disabled={creatingCat}
              className="shrink-0 rounded-md bg-[#2c1d14] px-3 py-1.5 text-xs font-semibold text-[#fffdf9] hover:bg-[#3f2a1d] disabled:opacity-50"
            >
              {creatingCat ? "Agregando…" : "Agregar"}
            </button>
          </form>
          <StatusBanner state={catCreateState} />
          <StatusBanner state={catDeleteState} />

          <ul className="mt-4 divide-y divide-beige-200 text-sm">
            {categories.map((cat) => (
              <li key={cat.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="font-medium text-cocoa-900">{cat.name}</p>
                  <p className="text-xs text-cocoa-500">{cat.requestsCount} solicitudes</p>
                </div>
                <form action={catDeleteFormAction}>
                  <input type="hidden" name="id" value={cat.id} />
                  <button
                    type="submit"
                    disabled={cat.requestsCount > 0}
                    title={
                      cat.requestsCount > 0
                        ? "Tiene solicitudes asociadas"
                        : "Eliminar categoría"
                    }
                    className="rounded border border-beige-300 bg-white px-2.5 py-1 text-xs text-cocoa-800 hover:bg-cocoa-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Eliminar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

