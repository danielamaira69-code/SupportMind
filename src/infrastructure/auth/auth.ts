import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { container } from "@/infrastructure/container";
import { authConfig } from "./auth.config";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      // Devuelve el usuario o null. Toda la lógica vive en el caso de uso.
      authorize: (credentials) => container.authenticateUser(credentials),
    }),
  ],
});