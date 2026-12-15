"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { getClientIp } from "@/infrastructure/auth/client-ip";
import { container } from "@/infrastructure/container";

export async function forgotPasswordAction(
  _previous: string | undefined,
  formData: FormData,
) {
  const ip = getClientIp(await headers());
  try {
    await container.requestPasswordReset(
      { email: String(formData.get("email") ?? "") },
      { ip },
    );
  } catch (error) {
    if (error instanceof ZodError) return error.issues[0]?.message ?? "Correo inválido.";
    throw error;
  }
  // redirect() lanza una excepción interna: va FUERA del try. La respuesta es
  // la misma exista o no la cuenta.
  redirect("/forgot-password?sent=1");
}
