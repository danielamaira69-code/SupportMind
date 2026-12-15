import { createHash, createHmac, randomBytes } from "node:crypto";
import type { SecureTokens } from "@/domain/ports/secure-tokens";
import { getEnv } from "@/infrastructure/config/env";

export class CryptoTokens implements SecureTokens {
  // 32 bytes aleatorios del generador criptográfico del sistema (256 bits):
  // imposible de adivinar. base64url es seguro para ir dentro de una URL.
  generateToken(): string {
    return randomBytes(32).toString("base64url");
  }

  // sha256 basta aquí porque el token ya es aleatorio y largo (no es una
  // contraseña humana, así que no hace falta un hash lento como bcrypt).
  hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  // HMAC con AUTH_SECRET: correos e IP quedan irreconocibles en la base y no
  // se pueden "adivinar" probando valores sin conocer el secreto.
  hashIdentifier(value: string): string {
    return createHmac("sha256", getEnv().AUTH_SECRET).update(value).digest("hex");
  }
}
