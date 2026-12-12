import bcrypt from "bcryptjs";
import type { PasswordHasher } from "@/domain/ports/password-hasher";

// Coste 12: buen equilibrio entre seguridad y velocidad en un MVP.
const COST = 12;

export class BcryptHasher implements PasswordHasher {
  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, COST);
  }
  verify(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}