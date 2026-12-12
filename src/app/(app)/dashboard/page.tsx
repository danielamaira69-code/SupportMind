import Link from "next/link";
import { auth, signOut } from "@/infrastructure/auth/auth";

// Esta página depende de la sesión de cada usuario: no hay un "marco estático"
// que mostrar antes de saber quién eres. Se renderiza en cada petición.
export const instant = false;

export default async function DashboardPage() {
  // Lee la sesión desde la cookie (por eso la página es dinámica).
  const session = await auth();

  // Acción del servidor: cierra la sesión y redirige al login.
  async function logout() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold">Hola, {session?.user.name}</h1>
      <p className="mt-2 text-cocoa-600">
        Rol: <strong>{session?.user.role}</strong> · {session?.user.email}
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/requests"
          className="rounded-lg bg-cocoa-800 px-4 py-2 text-ivory-50 transition hover:bg-cocoa-700"
        >
          Ver solicitudes
        </Link>
        <form action={logout}>
          <button className="rounded-lg border border-beige-300 bg-ivory-50 px-4 py-2 text-cocoa-800 transition hover:bg-ivory-200">
            Cerrar sesión
          </button>
        </form>
      </div>
    </main>
  );
}