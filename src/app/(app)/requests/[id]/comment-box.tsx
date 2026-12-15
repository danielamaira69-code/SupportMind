// Une el formulario con las acciones y determina qué controles puede usar cada rol.

import type { Actor } from "@/domain/rules/request-access";
import { canSeeInternalComments } from "@/domain/rules/request-access";
import { canManageRequest } from "@/domain/rules/request-workflow";
import { container } from "@/infrastructure/container";
import {
  CommentForm,
  type InitialReplyDraft,
} from "@/presentation/components/features/requests/comment-form";
import {
  addCommentAction,
  discardReplyDraftAction,
  generateReplyAction,
  publishReplyDraftAction,
  summarizeContextAction,
} from "./actions";

export async function CommentBox({ actor, requestId }: { actor: Actor; requestId: string }) {
  const canAssist = canManageRequest(actor);
  const activeDraft = canAssist
    ? await container.getActiveReplyDraft(actor, requestId)
    : null;

  const initialDraft: InitialReplyDraft | null = activeDraft
    ? {
        id: activeDraft.id,
        text: activeDraft.editedText ?? activeDraft.suggestedText,
        provider: activeDraft.provider,
        fallbackUsed: activeDraft.fallbackUsed,
        latencyMs: activeDraft.latencyMs,
      }
    : null;

  return (
    <CommentForm
      action={addCommentAction.bind(null, requestId)}
      generateAction={generateReplyAction.bind(null, requestId)}
      summarizeAction={summarizeContextAction.bind(null, requestId)}
      publishAction={publishReplyDraftAction.bind(null, requestId)}
      discardAction={discardReplyDraftAction.bind(null, requestId)}
      initialDraft={initialDraft}
      canWriteInternal={canSeeInternalComments(actor)}
      canAssist={canAssist}
    />
  );
}
