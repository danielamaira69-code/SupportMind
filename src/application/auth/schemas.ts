import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Correo inválido").transform((v) => v.trim().toLowerCase()),
  password: z.string().min(1, "La contraseña es obligatoria"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "El nombre es muy corto").max(80),
  email: z.email("Correo inválido").transform((v) => v.trim().toLowerCase()),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(72),
});