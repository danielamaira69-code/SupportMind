"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { ChangeState } from "./request-manage-form";

type Props = {
  action: (previous: ChangeState, formData: FormData) => Promise<ChangeState>;
};

const initialState: ChangeState = { status: "idle" };

// Confirmación en dos pasos sin JavaScript extra: primero se abre el
// bloque (<details>), y recién ahí aparece el botón destructivo.
export function RequestDeleteForm({ action }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <details className="rounded-[var(--radius-card)] border border-danger/30 bg-ivory-50 p-5">
      <summary className="cursor-pointer text-sm font-medium text-danger">
        Eliminar solicitud
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-3">
        <p className="text-sm text-cocoa-700">
          La solicitud dejará de mostrarse en los listados. Se conserva un registro de quién la
          eliminó y cuándo.
        </p>
        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={pending}
            className="flex items-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-medium text-ivory-50 transition hover:opacity-90 disabled:opacity-60"
          >
            {pending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            Sí, eliminar
          </button>
          <p role="status" className="text-sm text-danger">
            {state.status === "error" ? state.message : ""}
          </p>
        </div>
      </form>
    </details>
  );
}
