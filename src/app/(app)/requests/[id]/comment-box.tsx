// Une el formulario con las acciones y determina qué controles puede usar cada rol.

import type { Actor } from "@/domain/rules/request-access";
import { canSeeInternalComments } from "@/domain/rules/request-access";
import { canManageRequest } from "@/domain/rules/request-workflow";
import { CommentForm } from "@/presentation/components/features/requests/comment-form";
import { addCommentAction, generateReplyAction } from "./actions";

export function CommentBox({ actor, requestId }: { actor: Actor; requestId: string }) {
  return (
    <CommentForm
      action={addCommentAction.bind(null, requestId)}
      generateAction={generateReplyAction.bind(null, requestId)}
      canWriteInternal={canSeeInternalComments(actor)}
      canAssist={canManageRequest(actor)}
    />
  );
}
