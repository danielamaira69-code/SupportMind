import type { AuthAttemptKind } from "@/domain/enums/auth";

// Regla PURA del limitador: no sabe de bases de datos ni de relojes.
// Se cuenta por correo (protege una cuenta concreta) y por IP (protege contra
// quien prueba muchas cuentas). Superar CUALQUIERA de los dos topes bloquea.
const MINUTE_MS = 60_000;

export const AUTH_LIMITS: Record<
  AuthAttemptKind,
  { windowMs: number; maxPerEmail: number; maxPerIp: number }
> = {
  // 5 fallos por correo y 30 por IP cada 15 minutos.
  LOGIN: { windowMs: 15 * MINUTE_MS, maxPerEmail: 5, maxPerIp: 30 },
  // 3 solicitudes por correo y 10 por IP cada hora (evita el spam de correos).
  PASSWORD_RESET: { windowMs: 60 * MINUTE_MS, maxPerEmail: 3, maxPerIp: 10 },
};

export function isThrottled(
  kind: AuthAttemptKind,
  counts: { byEmail: number; byIp: number },
): boolean {
  const limit = AUTH_LIMITS[kind];
  return counts.byEmail >= limit.maxPerEmail || counts.byIp >= limit.maxPerIp;
}

// Un enlace de recuperación vive 30 minutos.
export const RESET_TOKEN_TTL_MS = 30 * MINUTE_MS;
