import { redirect } from "next/navigation";
import { canCreateRequest } from "@/domain/rules/request-access";
import { RequestForm } from "@/presentation/components/features/requests/request-form";
import { requireActor } from "../../current-actor";
import { createRequestAction } from "./actions";
export const instant = false;

export default async function NewRequestPage() {
  const actor = await requireActor();
  // Quien no puede crear ni siquiera ve el formulario.
  if (!canCreateRequest(actor)) redirect("/requests");

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-3xl font-semibold">Nueva solicitud</h1>
      <p className="mt-1 text-cocoa-600">Cuéntanos qué necesitas y te responderemos pronto.</p>
      <div className="mt-8 rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-6 shadow-[var(--shadow-card)]">
        <RequestForm action={createRequestAction} />
      </div>
    </main>
  );
}