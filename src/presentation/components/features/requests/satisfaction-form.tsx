"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { ChangeState } from "./request-manage-form";

type Props = {
  action: (previous: ChangeState, formData: FormData) => Promise<ChangeState>;
};

const SCORES = [1, 2, 3, 4, 5] as const;
const initialState: ChangeState = { status: "idle" };

// Grupo de botones de opción (radio): accesible con teclado y lector de pantalla.
export function SatisfactionForm({ action }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="mt-3 flex flex-col gap-3">
      <fieldset className="flex flex-wrap items-center gap-3">
        <legend className="mb-2 text-sm text-cocoa-700">
          ¿Qué tan satisfecho quedaste con la atención? (1 = nada, 5 = muy satisfecho)
        </legend>
        {SCORES.map((score) => (
          <label
            key={score}
            className="flex cursor-pointer items-center gap-1 rounded-lg border border-beige-300 bg-white px-3 py-2 text-sm text-cocoa-900 has-[:checked]:border-cocoa-700 has-[:checked]:bg-beige-100"
          >
            <input type="radio" name="score" value={score} required className="accent-cocoa-800" />
            {score}
          </label>
        ))}
      </fieldset>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="flex items-center gap-2 rounded-lg bg-cocoa-800 px-4 py-2 text-sm font-medium text-ivory-50 transition hover:bg-cocoa-700 disabled:opacity-60"
        >
          {pending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          Enviar valoración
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
