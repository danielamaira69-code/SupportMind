import { redirect } from "next/navigation";
import { auth } from "@/infrastructure/auth/auth";

// Segunda defensa: aunque el proxy fallara, esto bloquea el acceso.
export async function AuthGate({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <>{children}</>;
}