"use server";

import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { InvalidResetTokenError } from "@/domain/errors/app-error";
import { container } from "@/infrastructure/container";

export async function resetPasswordAction(
  _previous: string | undefined,
  formData: FormData,
) {
  try {
    await container.resetPassword({
      token: String(formData.get("token") ?? ""),
      password: String(formData.get("password") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    });
  } catch (error) {
    if (error instanceof ZodError) return error.issues[0]?.message ?? "Datos inválidos.";
    if (error instanceof InvalidResetTokenError) {
      return "El enlace no es válido o ya venció. Solicita uno nuevo.";
    }
    throw error;
  }
  // Fuera del try (redirect lanza una excepción interna).
  redirect("/login?reset=1");
}
