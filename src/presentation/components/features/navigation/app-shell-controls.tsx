"use client";

import { useState } from "react";
import { LogOut, Loader2 } from "lucide-react";

type Props = {
  role: string;
  userName?: string | null;
  userEmail?: string | null;
  onLogout: () => Promise<void> | void;
};

export function AppShellControls({ role, userName, userEmail, onLogout }: Props) {
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    await onLogout();
  }

  return (
    <div className="flex items-center gap-3">
      {(userName || userEmail || role) && (
        <div
          data-testid="active-account-badge"
          className="flex items-center gap-2 rounded-lg border border-beige-200 bg-ivory-50 px-3 py-1.5 text-xs text-cocoa-800"
        >
          <span className="max-w-[180px] truncate font-medium text-cocoa-900">
            {userName || userEmail}
          </span>
          <span className="rounded bg-cocoa-800 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-ivory-50">
            {role}
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={handleLogout}
        disabled={signingOut}
        className="flex items-center gap-1.5 rounded-lg border border-beige-300 bg-ivory-50 px-3 py-1.5 text-sm font-medium text-cocoa-800 transition hover:bg-beige-100 disabled:opacity-60"
      >
        {signingOut ? (
          <Loader2 size={15} className="animate-spin" aria-hidden="true" />
        ) : (
          <LogOut size={15} aria-hidden="true" />
        )}
        {signingOut ? "Saliendo…" : "Cerrar sesión"}
      </button>
    </div>
  );
}