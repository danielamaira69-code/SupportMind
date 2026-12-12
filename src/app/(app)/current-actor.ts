import { redirect } from "next/navigation";
import type { Actor } from "@/domain/rules/request-access";
import { auth } from "@/infrastructure/auth/auth";

export async function requireActor(): Promise<Actor> {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return { id: session.user.id, role: session.user.role };
}