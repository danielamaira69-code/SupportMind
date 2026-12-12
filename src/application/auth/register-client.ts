import { EmailAlreadyInUseError } from "@/domain/errors/app-error";
import type { PasswordHasher } from "@/domain/ports/password-hasher";
import type { UserRepository } from "@/domain/ports/user-repository";
import { registerSchema } from "./schemas";

export function makeRegisterClient(deps: {
  users: UserRepository;
  hasher: PasswordHasher;
}) {
  return async (input: unknown): Promise<{ id: string }> => {
    // Lanza ZodError si los datos son inválidos; la capa de entrada lo traduce.
    const data = registerSchema.parse(input);

    if (await deps.users.findByEmail(data.email)) {
      throw new EmailAlreadyInUseError();
    }

    const user = await deps.users.create({
      name: data.name,
      email: data.email,
      passwordHash: await deps.hasher.hash(data.password),
      // El rol está fijo AQUÍ, no viene del formulario: el registro público
      // jamás puede crear un administrador ni un agente.
      role: "CLIENT",
    });
    return { id: user.id };
  };
}