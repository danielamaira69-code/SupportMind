"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { ChangeState } from "./request-manage-form";

type Props = {
  action: (previous: ChangeState, formData: FormData) => Promise<ChangeState>;
  current: { title: string; description: string };
};

const FIELD = "rounded-lg border border-beige-300 bg-white px-3 py-2 text-cocoa-900";
const initialState: ChangeState = { status: "idle" };

// Formulario plegable: no ocupa espacio hasta que se necesita.
export function RequestEditForm({ action, current }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <details className="rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-5 shadow-[var(--shadow-card)]">
      <summary className="cursor-pointer text-sm font-medium text-cocoa-800">
        Editar título y descripción
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-cocoa-800">
          Título
          <input
            name="title"
            required
            minLength={5}
            maxLength={120}
            defaultValue={current.title}
            className={FIELD}
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-cocoa-800">
          Descripción
          <textarea
            name="description"
            required
            minLength={10}
            maxLength={5000}
            rows={6}
            defaultValue={current.description}
            className={FIELD}
          />
        </label>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={pending}
            className="flex items-center gap-2 rounded-lg bg-cocoa-800 px-4 py-2 text-sm font-medium text-ivory-50 transition hover:bg-cocoa-700 disabled:opacity-60"
          >
            {pending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            Guardar edición
          </button>
          <p
            role="status"
            className={`text-sm ${state.status === "error" ? "text-danger" : "text-success"}`}
          >
            {state.message}
          </p>
        </div>
      </form>
    </details>
  );
}
