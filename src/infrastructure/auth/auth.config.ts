import type { NextAuthConfig } from "next-auth";
import type { Role } from "@/domain/enums/role";

export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt" }, // Credentials no admite sesiones en base de datos
  providers: [], // se añaden en auth.ts
  callbacks: {
    // Se ejecuta en el proxy en cada petición: decide si se deja pasar.
    authorized({ auth, request }) {
      const path = request.nextUrl.pathname;
      const user = auth?.user;
      // Páginas de acceso: solo para quien NO ha iniciado sesión.
      const isAuthPage = ["/login", "/register", "/forgot-password", "/reset-password"].some(
        (prefix) => path.startsWith(prefix),
      );

      if (path === "/") return true;
      if (isAuthPage) {
        // Quien ya inició sesión no necesita ver el login.
        return user ? Response.redirect(new URL("/dashboard", request.nextUrl)) : true;
      }
      if (!user) return false; // Auth.js redirige a /login
      if (path.startsWith("/admin") && user.role !== "ADMIN") {
        return Response.redirect(new URL("/dashboard", request.nextUrl));
      }
      return true;
    },
    // Copia id y rol al token al iniciar sesión...
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
      }
      return token;
    },
    // ...y del token a la sesión que leerá la aplicación.
    session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role as Role;
      return session;
    },
  },
} satisfies NextAuthConfig; 