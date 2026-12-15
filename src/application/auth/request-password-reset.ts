import type { Mailer } from "@/domain/ports/mailer";
import type { PasswordResetRepository } from "@/domain/ports/password-reset-repository";
import type { SecureTokens } from "@/domain/ports/secure-tokens";
import type { UserRepository } from "@/domain/ports/user-repository";
import { RESET_TOKEN_TTL_MS } from "@/domain/rules/auth-throttle";
import { buildPasswordResetEmail } from "./password-reset-email";
import { forgotPasswordSchema } from "./schemas";
import type { Throttle } from "./throttle";

// Devuelve SIEMPRE void: exista o no el correo, esté o no bloqueado, la
// persona ve la misma respuesta. Así no se pueden descubrir cuentas.
export function makeRequestPasswordReset(deps: {
  users: UserRepository;
  resets: PasswordResetRepository;
  tokens: SecureTokens;
  mailer: Mailer;
  throttle: Throttle;
  appUrl: string;
}) {
  return async (input: unknown, context: { ip: string }): Promise<void> => {
    // Lanza ZodError si el formato del correo es inválido (no revela nada
    // sobre cuentas: solo avisa de un error de escritura).
    const { email } = forgotPasswordSchema.parse(input);

    // Demasiadas solicitudes: se ignora en silencio (misma respuesta).
    if (await deps.throttle.isBlocked("PASSWORD_RESET", email, context.ip)) return;
    // Se cuenta ANTES de buscar la cuenta, para que el conteo no dependa de
    // si el correo existe.
    await deps.throttle.record("PASSWORD_RESET", email, context.ip);

    const user = await deps.users.findByEmail(email);
    if (!user || !user.isActive) return;

    const token = deps.tokens.generateToken();
    await deps.resets.create({
      userId: user.id,
      tokenHash: deps.tokens.hashToken(token), // solo el hash se guarda
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    });

    const resetUrl = `${deps.appUrl}/reset-password?token=${token}`;
    // No se espera el envío: así la respuesta tarda lo mismo con o sin cuenta
    // y no se filtra su existencia por el tiempo. Si falla, solo se registra
    // (sin imprimir el correo del usuario).
    void deps.mailer
      .send(buildPasswordResetEmail({ to: user.email, name: user.name, resetUrl }))
      .catch((error: unknown) => {
        console.error(
          "[auth] No se pudo enviar el correo de recuperación:",
          error instanceof Error ? error.message : "error desconocido",
        );
      });
  };
}
