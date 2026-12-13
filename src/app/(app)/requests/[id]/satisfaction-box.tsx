import type { RequestDetail } from "@/domain/entities/request";
import { canRateSatisfaction, type Actor } from "@/domain/rules/request-access";
import { SatisfactionForm } from "@/presentation/components/features/requests/satisfaction-form";
import { rateSatisfactionAction } from "./actions";

// Muestra la valoración si ya existe, o el formulario si el cliente puede darla.
// Si no aplica a nadie (solicitud abierta), no pinta nada.
export function SatisfactionBox({ actor, request }: { actor: Actor; request: RequestDetail }) {
  const rated = request.satisfactionScore !== null;
  const canRate = canRateSatisfaction(actor, request);
  if (!rated && !canRate) return null;

  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">Satisfacción</h2>
      {rated ? (
        <p className="mt-2 text-cocoa-800">
          Valoración del cliente: <strong>{request.satisfactionScore} / 5</strong>
        </p>
      ) : (
        <SatisfactionForm action={rateSatisfactionAction.bind(null, request.id)} />
      )}
    </section>
  );
}
