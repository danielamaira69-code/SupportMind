"use server";

import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { signIn } from "@/infrastructure/auth/auth";
import { getClientIp } from "@/infrastructure/auth/client-ip";
import { container } from "@/infrastructure/container";

export async function loginAction(_previous: string | undefined, formData: FormData) {
  const input = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  // Solo para mostrar un mensaje útil: la protección real contra la fuerza
  // bruta está dentro del caso de uso authenticateUser.
  const ip = getClientIp(await headers());
  if (await container.checkLoginThrottle(input, { ip })) {
    return "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.";
  }

  try {
    await signIn("credentials", { ...input, redirectTo: "/dashboard" });
  } catch (error) {
    if (error instanceof AuthError) return "Correo o contraseña incorrectos.";
    // Si el inicio fue bien, signIn "lanza" una redirección interna de Next.js.
    // Hay que dejarla pasar, por eso se relanza todo lo demás.
    throw error;
  }
}
