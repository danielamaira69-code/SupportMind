import Link from "next/link";
import { PRIORITIES, REQUEST_STATUSES } from "@/domain/enums/request";
import type { RequestFilters } from "@/domain/entities/request";
import { PRIORITY_LABELS, STATUS_LABELS } from "./request-badges";

const FIELD = "rounded-lg border border-beige-300 bg-white px-3 py-2 text-cocoa-900";

export function RequestFiltersForm({
  basePath,
  current,
}: {
  basePath: string;
  current: RequestFilters;
}) {
  return (
    // method="get": los valores viajan en la URL, así se pueden compartir y recargar.
    <form
      method="get"
      action={basePath}
      role="search"
      className="mt-8 grid gap-4 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end"
    >
      <label className="flex flex-col gap-1 text-sm font-medium text-cocoa-800">
        Buscar
        <input
          type="search"
          name="search"
          maxLength={100}
          defaultValue={current.search ?? ""}
          placeholder="Título o descripción"
          className={FIELD}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-cocoa-800">
        Estado
        <select name="status" defaultValue={current.status ?? ""} className={FIELD}>
          <option value="">Todos</option>
          {REQUEST_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-cocoa-800">
        Prioridad
        <select name="priority" defaultValue={current.priority ?? ""} className={FIELD}>
          <option value="">Todas</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </select>
      </label>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          className="rounded-lg bg-cocoa-800 px-4 py-2 text-sm font-medium text-ivory-50 transition hover:bg-cocoa-700"
        >
          Filtrar
        </button>
        <Link href={basePath} className="text-sm text-cocoa-600 underline hover:text-cocoa-800">
          Limpiar
        </Link>
      </div>
    </form>
  );
}