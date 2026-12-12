"use server";

import { AuthError } from "next-auth";
import { ZodError } from "zod";
import { EmailAlreadyInUseError } from "@/domain/errors/app-error";
import { signIn } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";

export async function registerAction(_previous: string | undefined, formData: FormData) {
  const input = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };

  try {
    await container.registerClient(input);
    await signIn("credentials", {
      email: input.email,
      password: input.password,
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof ZodError) return error.issues[0]?.message ?? "Datos inválidos.";
    if (error instanceof EmailAlreadyInUseError) return "Ese correo ya está registrado.";
    if (error instanceof AuthError) return "Cuenta creada, pero no se pudo iniciar sesión.";
    throw error;
  }
}