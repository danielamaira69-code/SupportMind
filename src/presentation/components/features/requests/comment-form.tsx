"use client";

import { useActionState, useState } from "react";
import { FileText, Loader2, Send, Sparkles, Trash2, Wand2 } from "lucide-react";
import type { ReplyMode } from "@/domain/enums/reply-assistant";
import type { ChangeState } from "./request-manage-form";

export type AiReplyActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  draft?: string;
  draftId?: string;
  mode?: ReplyMode;
  provider?: string;
  fallbackUsed?: boolean;
  latencyMs?: number;
};

export type AiSummaryActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  summary?: string;
  keyPoints?: string[];
  provider?: string;
  fallbackUsed?: boolean;
  latencyMs?: number;
  generatedAt?: number;
};

export type DraftMutationState = ChangeState & { draftId?: string };

export type InitialReplyDraft = {
  id: string;
  text: string;
  provider: string;
  fallbackUsed: boolean;
  latencyMs: number;
};

type Props = {
  action: (previous: ChangeState, formData: FormData) => Promise<ChangeState>;
  generateAction: (
    previous: AiReplyActionState,
    formData: FormData,
  ) => Promise<AiReplyActionState>;
  summarizeAction: (
    previous: AiSummaryActionState,
    formData: FormData,
  ) => Promise<AiSummaryActionState>;
  publishAction: (
    previous: DraftMutationState,
    formData: FormData,
  ) => Promise<DraftMutationState>;
  discardAction: (
    previous: DraftMutationState,
    formData: FormData,
  ) => Promise<DraftMutationState>;
  initialDraft: InitialReplyDraft | null;
  canWriteInternal: boolean;
  canAssist: boolean;
};

const TONE_AND_EDIT_MODES: { mode: Exclude<ReplyMode, "suggest">; label: string }[] = [
  { mode: "formal", label: "Tono formal" },
  { mode: "friendly", label: "Tono cercano" },
  { mode: "shorter", label: "Más corto" },
  { mode: "improve", label: "Mejorar redacción" },
];

const initialState: ChangeState = { status: "idle" };
const initialReplyState: AiReplyActionState = { status: "idle" };
const initialSummaryState: AiSummaryActionState = { status: "idle" };
const initialMutationState: DraftMutationState = { status: "idle" };

function DraftEditor({
  draft,
  generating,
  generateFormAction,
  publishFormAction,
  publishing,
  publishState,
  discardFormAction,
  discarding,
  discardState,
}: {
  draft: InitialReplyDraft;
  generating: boolean;
  generateFormAction: (payload: FormData) => void;
  publishFormAction: (payload: FormData) => void;
  publishing: boolean;
  publishState: DraftMutationState;
  discardFormAction: (payload: FormData) => void;
  discarding: boolean;
  discardState: DraftMutationState;
}) {
  // Cada borrador nuevo monta este editor con su id como key, evitando efectos
  // para sincronizar el texto cuando la IA genera una nueva versión.
  const [draftText, setDraftText] = useState(draft.text);
  const busy = generating || publishing || discarding;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-beige-200 bg-ivory-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="reply-draft-content" className="text-sm font-medium text-cocoa-800">
          Revisa y ajusta la respuesta antes de publicarla
        </label>
        <span className="text-xs text-cocoa-600">
          {draft.provider}
          {draft.fallbackUsed ? " (respaldo)" : ""}
          {` · ${draft.latencyMs} ms`}
        </span>
      </div>

      {/* Herramientas de tono y redacción sobre el texto actual en pantalla */}
      <div className="flex flex-wrap items-center gap-2">
        {TONE_AND_EDIT_MODES.map((item) => (
          <form key={item.mode} action={generateFormAction}>
            <input type="hidden" name="mode" value={item.mode} />
            <input type="hidden" name="currentDraft" value={draftText} />
            <input type="hidden" name="replaceDraftId" value={draft.id} />
            <button
              type="submit"
              disabled={busy || !draftText.trim()}
              className="flex items-center gap-1.5 rounded-lg border border-beige-300 bg-white px-2.5 py-1.5 text-xs font-medium text-cocoa-800 transition hover:border-latte-300 disabled:opacity-60"
            >
              <Wand2 size={13} aria-hidden="true" />
              {item.label}
            </button>
          </form>
        ))}
      </div>

      <textarea
        id="reply-draft-content"
        value={draftText}
        onChange={(event) => setDraftText(event.target.value)}
        maxLength={2000}
        rows={5}
        className="rounded-lg border border-beige-300 bg-white px-3 py-2 text-cocoa-900"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <form action={publishFormAction}>
            <input type="hidden" name="draftId" value={draft.id} />
            <input type="hidden" name="content" value={draftText} />
            <button
              type="submit"
              disabled={busy || !draftText.trim()}
              className="flex items-center gap-2 rounded-lg bg-cocoa-800 px-4 py-2 text-sm font-medium text-ivory-50 transition hover:bg-cocoa-700 disabled:opacity-60"
            >
              {publishing ? (
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              ) : (
                <Send size={15} aria-hidden="true" />
              )}
              Aprobar y publicar respuesta
            </button>
          </form>

          <form action={discardFormAction}>
            <input type="hidden" name="draftId" value={draft.id} />
            <input type="hidden" name="editedText" value={draftText} />
            <button
              type="submit"
              disabled={busy}
              className="flex items-center gap-1.5 rounded-lg border border-beige-300 bg-white px-3 py-2 text-sm font-medium text-cocoa-700 transition hover:border-danger/50 hover:text-danger disabled:opacity-60"
            >
              {discarding ? (
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 size={15} aria-hidden="true" />
              )}
              Descartar
            </button>
          </form>
        </div>

        {(publishState.status === "error" || discardState.status === "error") && (
          <p role="status" className="text-sm text-danger">
            {publishState.status === "error" ? publishState.message : discardState.message}
          </p>
        )}
      </div>
    </div>
  );
}

export function CommentForm({
  action,
  generateAction,
  summarizeAction,
  publishAction,
  discardAction,
  initialDraft,
  canWriteInternal,
  canAssist,
}: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [replyState, generateFormAction, generating] = useActionState(
    generateAction,
    initialReplyState,
  );
  const [summaryState, summarizeFormAction, summarizing] = useActionState(
    summarizeAction,
    initialSummaryState,
  );
  const [publishState, publishFormAction, publishing] = useActionState(
    publishAction,
    initialMutationState,
  );
  const [discardState, discardFormAction, discarding] = useActionState(
    discardAction,
    initialMutationState,
  );
  const [hiddenSummaryAt, setHiddenSummaryAt] = useState<number | null>(null);

  const candidateDraft: InitialReplyDraft | null =
    replyState.status === "success" && replyState.draftId && replyState.draft
      ? {
          id: replyState.draftId,
          text: replyState.draft,
          provider: replyState.provider ?? "",
          fallbackUsed: Boolean(replyState.fallbackUsed),
          latencyMs: replyState.latencyMs ?? 0,
        }
      : initialDraft;

  const isDraftClosed =
    candidateDraft !== null &&
    ((publishState.status === "ok" && publishState.draftId === candidateDraft.id) ||
      (discardState.status === "ok" && discardState.draftId === candidateDraft.id));

  const activeDraft = isDraftClosed ? null : candidateDraft;
  const showSummary =
    summaryState.status === "success" &&
    summaryState.summary &&
    summaryState.generatedAt !== hiddenSummaryAt;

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
                Resume el caso o genera una propuesta basada en la solicitud y la conversación pública.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <form action={summarizeFormAction}>
                <button
                  type="submit"
                  disabled={summarizing || generating}
                  className="flex items-center gap-2 rounded-lg border border-beige-300 bg-white px-3 py-2 text-sm font-medium text-cocoa-800 transition hover:border-latte-300 disabled:opacity-60"
                >
                  {summarizing ? (
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <FileText size={15} aria-hidden="true" />
                  )}
                  {summarizing ? "Resumiendo…" : "Resumir contexto"}
                </button>
              </form>

              <form action={generateFormAction}>
                <input type="hidden" name="mode" value="suggest" />
                {activeDraft && <input type="hidden" name="replaceDraftId" value={activeDraft.id} />}
                <button
                  type="submit"
                  disabled={generating || publishing || discarding}
                  className="flex items-center gap-2 rounded-lg border border-beige-300 bg-white px-3 py-2 text-sm font-medium text-cocoa-800 transition hover:border-latte-300 disabled:opacity-60"
                >
                  {generating ? (
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles size={15} aria-hidden="true" />
                  )}
                  {generating
                    ? "Generando…"
                    : activeDraft
                      ? "Sugerir otra respuesta"
                      : "Generar borrador"}
                </button>
              </form>
            </div>
          </div>

          {!generating && replyState.message && (
            <p
              role="status"
              className={`mt-3 text-sm ${replyState.status === "error" ? "text-danger" : "text-cocoa-600"}`}
            >
              {replyState.message}
            </p>
          )}

          {!summarizing && summaryState.status === "error" && summaryState.message && (
            <p role="status" className="mt-3 text-sm text-danger">
              {summaryState.message}
            </p>
          )}

          {showSummary && (
            <div className="mt-3 rounded-lg border border-beige-200 bg-white p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-cocoa-900">Resumen del contexto</strong>
                <button
                  type="button"
                  onClick={() => setHiddenSummaryAt(summaryState.generatedAt ?? null)}
                  className="text-xs text-cocoa-600 underline hover:text-cocoa-800"
                >
                  Ocultar
                </button>
              </div>
              <p className="mt-1.5 text-cocoa-800">{summaryState.summary}</p>
              {summaryState.keyPoints && summaryState.keyPoints.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-cocoa-700">
                  {summaryState.keyPoints.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-xs text-cocoa-500">
                {summaryState.provider}
                {summaryState.fallbackUsed ? " (respaldo)" : ""}
                {summaryState.latencyMs ? ` · ${summaryState.latencyMs} ms` : ""}
              </p>
            </div>
          )}
        </section>
      )}

      {activeDraft ? (
        <DraftEditor
          key={activeDraft.id}
          draft={activeDraft}
          generating={generating}
          generateFormAction={generateFormAction}
          publishFormAction={publishFormAction}
          publishing={publishing}
          publishState={publishState}
          discardFormAction={discardFormAction}
          discarding={discarding}
          discardState={discardState}
        />
      ) : (
        <form action={formAction} className="flex flex-col gap-3">
          <label htmlFor="comment-content" className="sr-only">
            Nuevo comentario
          </label>
          <textarea
            id="comment-content"
            name="content"
            required
            maxLength={2000}
            rows={4}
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
            {publishState.status === "ok" && (
              <p role="status" className="text-sm text-success">
                {publishState.message}
              </p>
            )}
            {discardState.status === "ok" && (
              <p role="status" className="text-sm text-cocoa-600">
                {discardState.message}
              </p>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
