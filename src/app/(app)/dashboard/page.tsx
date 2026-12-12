import { auth, signOut } from "@/infrastructure/auth/auth";

export default async function DashboardPage() {
  const session = await auth();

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
      <form action={logout} className="mt-8">
        <button className="rounded-lg border border-beige-300 bg-ivory-50 px-4 py-2 text-cocoa-800 transition hover:bg-ivory-200">
          Cerrar sesión
        </button>
      </form>
    </main>
  );
}