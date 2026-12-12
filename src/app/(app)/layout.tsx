import { Suspense } from "react";
import { AuthGate } from "./auth-gate";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-cocoa-600">Cargando…</p>}>
      <AuthGate>{children}</AuthGate>
    </Suspense>
  );
}