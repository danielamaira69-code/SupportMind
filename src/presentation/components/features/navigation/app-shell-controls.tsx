"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

type Props = {
  onLogout: () => Promise<void>;
};

function isTypingElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

export function AppShellControls({ onLogout }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (isTypingElement(event.target)) return;

      event.preventDefault();
      if (pathname === "/dashboard") {
        router.push("/requests");
      } else {
        router.push("/dashboard");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pathname, router]);

  return (
    <header className="border-b border-cocoa-200 bg-cream-50/90 px-6 py-3">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        <nav className="flex items-center gap-4 text-sm font-medium text-cocoa-700">
          <Link
            href="/dashboard"
            className={pathname === "/dashboard" ? "text-cocoa-950 underline underline-offset-4" : "hover:text-cocoa-950"}
          >
            Dashboard
          </Link>
          <Link
            href="/requests"
            className={pathname?.startsWith("/requests") ? "text-cocoa-950 underline underline-offset-4" : "hover:text-cocoa-950"}
          >
            Solicitudes
          </Link>
        </nav>

        <form action={onLogout}>
          <button
            type="submit"
            className="rounded-md border border-cocoa-300 bg-white px-3 py-1.5 text-xs font-medium text-cocoa-800 hover:bg-cocoa-100"
          >
            Cerrar sesión
          </button>
        </form>
      </div>
    </header>
  );
}
