export interface NewResetToken {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface PasswordResetRepository {
  // Invalida los enlaces anteriores sin usar de ese usuario y guarda el nuevo.
  create(data: NewResetToken): Promise<void>;
  // true solo si el token existe, no se usó, no venció y el usuario está activo.
  isValid(tokenHash: string, now: Date): Promise<boolean>;
  // En UNA transacción: consume el token (un solo uso) y cambia la contraseña.
  // Devuelve false si el token no es válido; no cambia nada en ese caso.
  consumeAndSetPassword(
    tokenHash: string,
    newPasswordHash: string,
    now: Date,
  ): Promise<boolean>;
}
