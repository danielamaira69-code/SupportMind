import { Suspense } from "react";
import { auth } from "@/infrastructure/auth/auth";
import { AuthGate } from "./auth-gate";
import { requireActor } from "./current-actor";
import { logoutAction } from "./logout-action";
import { AppShellControls } from "@/presentation/components/features/navigation/app-shell-controls";

async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const [actor, session] = await Promise.all([requireActor(), auth()]);
  return (
    <>
      <AppShellControls
        role={actor.role}
        userName={session?.user?.name}
        userEmail={session?.user?.email}
        onLogout={logoutAction}
      />
      {children}
    </>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-cocoa-600">Cargando…</p>}>
      <AuthGate>
        <AuthenticatedShell>{children}</AuthenticatedShell>
      </AuthGate>
    </Suspense>
  );
}