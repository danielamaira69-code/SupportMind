import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { container } from "@/infrastructure/container";
import { authConfig } from "./auth.config";
import { getClientIp } from "./client-ip";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      // Devuelve el usuario o null. Toda la lógica vive en el caso de uso.
      // La IP sale de la petición real (no del formulario) para el límite de intentos.
      authorize: (credentials, request) =>
        container.authenticateUser(credentials, { ip: getClientIp(request.headers) }),
    }),
  ],
});