import { Suspense } from "react";
import { AuthGate } from "./auth-gate";
import { logoutAction } from "./logout-action";
import { AppShellControls } from "@/presentation/components/features/navigation/app-shell-controls";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-cocoa-600">Cargando…</p>}>
      <AuthGate>
        <AppShellControls onLogout={logoutAction} />
        {children}
      </AuthGate>
    </Suspense>
  );
}
