import { InvalidResetTokenError } from "@/domain/errors/app-error";
import type { PasswordHasher } from "@/domain/ports/password-hasher";
import type { PasswordResetRepository } from "@/domain/ports/password-reset-repository";
import type { SecureTokens } from "@/domain/ports/secure-tokens";
import { resetPasswordSchema } from "./schemas";

export function makeResetPassword(deps: {
  resets: PasswordResetRepository;
  tokens: SecureTokens;
  hasher: PasswordHasher;
}) {
  return async (input: unknown): Promise<void> => {
    // ZodError si la contraseña es débil o no coincide con la confirmación.
    const data = resetPasswordSchema.parse(input);

    const newHash = await deps.hasher.hash(data.password);
    // La base consume el token y cambia la clave en una sola transacción:
    // dos clics o dos pestañas no pueden usar el mismo enlace dos veces.
    const done = await deps.resets.consumeAndSetPassword(
      deps.tokens.hashToken(data.token),
      newHash,
      new Date(),
    );
    if (!done) throw new InvalidResetTokenError();
  };
}
