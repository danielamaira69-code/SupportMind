"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/infrastructure/auth/auth";

export async function loginAction(_previous: string | undefined, formData: FormData) {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) return "Correo o contraseña incorrectos.";
    // Si el inicio fue bien, signIn "lanza" una redirección interna de Next.js.
    // Hay que dejarla pasar, por eso se relanza todo lo demás.
    throw error;
  }
}