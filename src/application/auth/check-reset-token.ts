import type { PasswordResetRepository } from "@/domain/ports/password-reset-repository";
import type { SecureTokens } from "@/domain/ports/secure-tokens";
import { resetTokenSchema } from "./schemas";

// Lo usa la página para decidir si muestra el formulario o "enlace inválido".
export function makeCheckResetToken(deps: {
  resets: PasswordResetRepository;
  tokens: SecureTokens;
}) {
  return async (token: unknown): Promise<boolean> => {
    const parsed = resetTokenSchema.safeParse(token);
    if (!parsed.success) return false;
    return deps.resets.isValid(deps.tokens.hashToken(parsed.data), new Date());
  };
}
