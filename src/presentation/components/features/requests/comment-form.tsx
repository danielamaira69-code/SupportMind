"use client";

import { useActionState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import type { ChangeState } from "./request-manage-form";

export type AiReplyActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  draft?: string;
  provider?: string;
  fallbackUsed?: boolean;
  latencyMs?: number;
};

type Props = {
  action: (previous: ChangeState, formData: FormData) => Promise<ChangeState>;
  generateAction: (
    previous: AiReplyActionState,
    formData: FormData,
  ) => Promise<AiReplyActionState>;
  canWriteInternal: boolean;
  canAssist: boolean;
};

const initialState: ChangeState = { status: "idle" };
const initialReplyState: AiReplyActionState = { status: "idle" };

export function CommentForm({
  action,
  generateAction,
  canWriteInternal,
  canAssist,
}: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [replyState, generateFormAction, generating] = useActionState(
    generateAction,
    initialReplyState,
  );

  return (
    <div className="mt-4 flex flex-col gap-3">
      {canAssist && (
        <section className="rounded-xl border border-beige-200 bg-ivory-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-cocoa-900">
                <Sparkles size={16} className="text-latte-500" aria-hidden="true" />
                Asistente de respuestas
              </h3>
              <p className="mt-1 text-xs text-cocoa-600">
                Genera una propuesta basada en la solicitud y la conversación pública.
              </p>
            </div>
            <form action={generateFormAction}>
              <button
                type="submit"
                disabled={generating}
                className="flex items-center gap-2 rounded-lg border border-beige-300 bg-white px-3 py-2 text-sm font-medium text-cocoa-800 transition hover:border-latte-300 disabled:opacity-60"
              >
                {generating ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles size={15} aria-hidden="true" />
                )}
                {generating ? "Generando…" : "Generar borrador"}
              </button>
            </form>
          </div>

          {replyState.message && (
            <p
              role="status"
              className={`mt-3 text-sm ${replyState.status === "error" ? "text-danger" : "text-cocoa-600"}`}
            >
              {replyState.message}
            </p>
          )}

          {replyState.status === "success" && replyState.draft && (
            <p className="mt-2 text-xs text-cocoa-500">
              Generado con {replyState.provider}
              {replyState.fallbackUsed ? " (proveedor de respaldo)" : ""}
              {replyState.latencyMs ? ` · ${replyState.latencyMs} ms` : ""}.
              Revisa y edita el texto antes de enviarlo.
            </p>
          )}
        </section>
      )}

      <form action={formAction} className="flex flex-col gap-3">
        <label htmlFor="comment-content" className="sr-only">
          Nuevo comentario
        </label>
        <textarea
          key={replyState.draft ?? "empty"}
          id="comment-content"
          name="content"
          required
          maxLength={2000}
          rows={4}
          defaultValue={replyState.draft ?? ""}
          placeholder="Escribe un comentario o genera un borrador con IA…"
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
    </div>
  );
}
