"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

type Props = {
  active: boolean; // true mientras la IA siga trabajando
  intervalMs?: number;
};

// "Polling corto": mientras la IA trabaja, pide a Next.js que vuelva a
// renderizar la página cada pocos segundos. Cuando el estado pasa a DONE o
// FAILED, "active" es false, el efecto se limpia y deja de consultar.
// No pinta nada: solo es el temporizador.
export function AiStatusPoller({ active, intervalMs = 3000 }: Props) {
  const router = useRouter();

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => router.refresh(), intervalMs);
    return () => clearInterval(timer);
  }, [active, intervalMs, router]);

  return null;
}
