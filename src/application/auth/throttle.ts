import type { AuthAttemptKind } from "@/domain/enums/auth";
import type { AuthAttemptRepository } from "@/domain/ports/auth-attempt-repository";
import type { SecureTokens } from "@/domain/ports/secure-tokens";
import { AUTH_LIMITS, isThrottled } from "@/domain/rules/auth-throttle";

// Pegamento entre la regla pura (domain) y el almacén de intentos. Lo usan el
// login y la recuperación de contraseña para no duplicar la lógica.
export function makeThrottle(deps: { attempts: AuthAttemptRepository; tokens: SecureTokens }) {
  const ids = (email: string, ip: string) => ({
    email: deps.tokens.hashIdentifier(`email:${email}`),
    ip: deps.tokens.hashIdentifier(`ip:${ip}`),
  });

  return {
    async isBlocked(kind: AuthAttemptKind, email: string, ip: string): Promise<boolean> {
      const id = ids(email, ip);
      const since = new Date(Date.now() - AUTH_LIMITS[kind].windowMs);
      const [byEmail, byIp] = await Promise.all([
        deps.attempts.countSince(kind, id.email, since),
        deps.attempts.countSince(kind, id.ip, since),
      ]);
      return isThrottled(kind, { byEmail, byIp });
    },

    // Se cuenta contra el correo y la IP a la vez, exista o no la cuenta.
    async record(kind: AuthAttemptKind, email: string, ip: string): Promise<void> {
      const id = ids(email, ip);
      await deps.attempts.record(kind, [id.email, id.ip]);
    },

    // Un login correcto borra los fallos de ESA cuenta (no los de la IP).
    async clearEmail(kind: AuthAttemptKind, email: string): Promise<void> {
      await deps.attempts.clear(kind, ids(email, "").email);
    },
  };
}

export type Throttle = ReturnType<typeof makeThrottle>;
