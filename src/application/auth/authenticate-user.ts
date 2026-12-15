import type { Role } from "@/domain/enums/role";
import type { PasswordHasher } from "@/domain/ports/password-hasher";
import type { UserRepository } from "@/domain/ports/user-repository";
import { loginSchema } from "./schemas";
import type { Throttle } from "./throttle";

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
  throttle: Throttle;
}) {
  // "context.ip" sale de las cabeceras de la petición, nunca del formulario.
  return async (
    input: unknown,
    context: { ip: string },
  ): Promise<AuthenticatedUser | null> => {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) return null;
    const { email, password } = parsed.data;

    // Límite de intentos: se aplica AQUÍ (y no solo en el formulario) porque
    // /api/auth/callback/credentials también llega a este caso de uso.
    // Bloqueado = mismo resultado que una clave mala (null), sin verificar nada.
    if (await deps.throttle.isBlocked("LOGIN", email, context.ip)) return null;

    const user = await deps.users.findByEmail(email);
    // Mismo resultado (null) para "no existe", "inactivo" y "clave mala":
    // no le damos pistas a quien intente adivinar correos. Los tres casos
    // cuentan como intento fallido, exista o no la cuenta.
    const ok =
      user && user.isActive ? await deps.hasher.verify(password, user.passwordHash) : false;

    if (!user || !ok) {
      await deps.throttle.record("LOGIN", email, context.ip);
      return null;
    }

    await deps.throttle.clearEmail("LOGIN", email);
    return { id: user.id, name: user.name, email: user.email, role: user.role };
  };
}
