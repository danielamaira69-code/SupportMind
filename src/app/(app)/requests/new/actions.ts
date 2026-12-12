//Lo que recibe el servidor al enviarlo
"use server";

import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { ForbiddenError } from "@/domain/errors/app-error";
import { container } from "@/infrastructure/container";
import { requireActor } from "../../current-actor";

export async function createRequestAction(_previous: string | undefined, formData: FormData) {
  const actor = await requireActor();

  let id: string;
  try {
    ({ id } = await container.createRequest(actor, {
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? ""),
    }));
  } catch (error) {
    if (error instanceof ZodError) return error.issues[0]?.message ?? "Datos inválidos.";
    if (error instanceof ForbiddenError) return "Solo los clientes pueden crear solicitudes.";
    throw error;
  }

  // redirect va FUERA del try: funciona lanzando una excepción interna.
  redirect(`/requests/${id}`);
}