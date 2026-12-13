import type { RequestDetail } from "@/domain/entities/request";
import {
  canDeleteRequest,
  canEditRequest,
  type Actor,
} from "@/domain/rules/request-access";
import { RequestDeleteForm } from "@/presentation/components/features/requests/request-delete-form";
import { RequestEditForm } from "@/presentation/components/features/requests/request-edit-form";
import { deleteRequestAction, editRequestAction } from "./actions";

// Editar y eliminar: cada bloque aparece solo si la regla de domain lo permite.
// La regla se vuelve a comprobar en el servidor al ejecutar la acción, así que
// esconder el botón es comodidad de la pantalla, no seguridad.
export function EditPanel({ actor, request }: { actor: Actor; request: RequestDetail }) {
  const canEdit = canEditRequest(actor, request);
  const canDelete = canDeleteRequest(actor, request);
  if (!canEdit && !canDelete) return null;

  return (
    <section className="mt-8 flex flex-col gap-3">
      {canEdit && (
        <RequestEditForm
          // La key reinicia el formulario si el contenido cambió en el servidor.
          key={`${request.title}-${request.description.length}`}
          action={editRequestAction.bind(null, request.id)}
          current={{ title: request.title, description: request.description }}
        />
      )}
      {canDelete && <RequestDeleteForm action={deleteRequestAction.bind(null, request.id)} />}
    </section>
  );
}
