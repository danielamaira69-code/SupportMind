//une el formulario con la acción y le dice si el rol puede escribir internos. Mismo patrón que manage-panel.tsx.

import { canSeeInternalComments, type Actor } from "@/domain/rules/request-access";
import { CommentForm } from "@/presentation/components/features/requests/comment-form";
import { addCommentAction } from "./actions";

export function CommentBox({ actor, requestId }: { actor: Actor; requestId: string }) {
  return (
    <CommentForm
      // bind fija el id de la solicitud como primer argumento de la acción.
      action={addCommentAction.bind(null, requestId)}
      canWriteInternal={canSeeInternalComments(actor)}
    />
  );
}