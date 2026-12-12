import type { Role } from "@/domain/enums/role";
import type { PasswordHasher } from "@/domain/ports/password-hasher";
import type { UserRepository } from "@/domain/ports/user-repository";
import { loginSchema } from "./schemas";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

// Fábrica: recibe sus dependencias (puertos) y devuelve el caso de uso.
// Así no sabe nada de Prisma ni de bcrypt, y es fácil de probar.
export function makeAuthenticateUser(deps: {
  users: UserRepository;
  hasher: PasswordHasher;
}) {
  return async (input: unknown): Promise<AuthenticatedUser | null> => {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) return null;

    const user = await deps.users.findByEmail(parsed.data.email);
    // Mismo resultado (null) para "no existe", "inactivo" y "clave mala":
    // no le damos pistas a quien intente adivinar correos.
    if (!user || !user.isActive) return null;

    const ok = await deps.hasher.verify(parsed.data.password, user.passwordHash);
    if (!ok) return null;

    return { id: user.id, name: user.name, email: user.email, role: user.role };
  };
}