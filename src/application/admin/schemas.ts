import { z } from "zod";
import { ROLES } from "@/domain/enums/role";

export const createManagedUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(80, "El nombre no puede superar los 80 caracteres."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Introduce un correo electrónico válido.")
    .max(120),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .max(100, "La contraseña es demasiado larga."),
  role: z.enum(ROLES, { message: "Rol inválido." }),
  departmentId: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export const updateManagedUserSchema = z.object({
  userId: z.string().trim().min(1, "Usuario inválido."),
  role: z.enum(ROLES, { message: "Rol inválido." }),
  isActive: z.boolean(),
  departmentId: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export const catalogNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(60, "El nombre no puede superar los 60 caracteres."),
});
