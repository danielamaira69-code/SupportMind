"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { ChangeState } from "./request-manage-form";

type Props = {
  // La acción llega por props: esta capa no importa nada de "app/".
  action: (previous: ChangeState, formData: FormData) => Promise<ChangeState>;
  // Si es false (clientes), no se muestra el selector de visibilidad.
  canWriteInternal: boolean;
};

const initialState: ChangeState = { status: "idle" };

export function CommentForm({ action, canWriteInternal }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="mt-4 flex flex-col gap-3">
      {/* Etiqueta solo para lectores de pantalla (sr-only) */}
      <label htmlFor="comment-content" className="sr-only">
        Nuevo comentario
      </label>
      <textarea
        id="comment-content"
        name="content"
        required
        maxLength={2000}
        rows={3}
        placeholder="Escribe un comentario…"
        className="rounded-lg border border-beige-300 bg-white px-3 py-2 text-cocoa-900"
      />

      <div className="flex flex-wrap items-center gap-3">
        {canWriteInternal && (
          <select
            name="visibility"
            defaultValue="PUBLIC"
            aria-label="Visibilidad del comentario"
            className="rounded-lg border border-beige-300 bg-white px-3 py-2 text-sm text-cocoa-900"
          >
            <option value="PUBLIC">Público (lo ve el cliente)</option>
            <option value="INTERNAL">Interno (solo personal)</option>
          </select>
        )}

        <button
          type="submit"
          disabled={pending}
          className="flex items-center gap-2 rounded-lg bg-cocoa-800 px-4 py-2 text-sm font-medium text-ivory-50 transition hover:bg-cocoa-700 disabled:opacity-60"
        >
          {pending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          Comentar
        </button>

        <p
          role="status"
          className={`text-sm ${state.status === "error" ? "text-danger" : "text-success"}`}
        >
          {state.message}
        </p>
      </div>
    </form>
  );
}