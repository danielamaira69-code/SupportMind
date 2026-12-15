import { loginSchema } from "./schemas";
import type { Throttle } from "./throttle";

// Solo LEE (no cuenta nada): lo usa el formulario de login para poder mostrar
// "demasiados intentos" en vez del mensaje genérico. La protección real está
// en authenticateUser; esto es únicamente para la experiencia de usuario.
export function makeCheckLoginThrottle(deps: { throttle: Throttle }) {
  return async (input: unknown, context: { ip: string }): Promise<boolean> => {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) return false;
    return deps.throttle.isBlocked("LOGIN", parsed.data.email, context.ip);
  };
}
