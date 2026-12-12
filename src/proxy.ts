import NextAuth from "next-auth";
import { authConfig } from "@/infrastructure/auth/auth.config";

// Next.js 16: el archivo se llama proxy.ts y debe exportar "proxy".
// Usa SOLO authConfig (sin base de datos).
export const proxy = NextAuth(authConfig).auth;

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};