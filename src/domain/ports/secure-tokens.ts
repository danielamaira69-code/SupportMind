export interface SecureTokens {
  // Token aleatorio impredecible para enviar al usuario.
  generateToken(): string;
  // Resumen irreversible del token: es lo único que se guarda.
  hashToken(token: string): string;
  // HMAC con secreto del servidor para correos/IP (no se guardan en claro).
  hashIdentifier(value: string): string;
}
