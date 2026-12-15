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

// Recuperación de contraseña
export const forgotPasswordSchema = z.object({
  email: z.email("Correo inválido").transform((v) => v.trim().toLowerCase()),
});

// El token viaja en la URL: se limita su largo para no procesar basura enorme.
export const resetTokenSchema = z.string().min(20).max(200);

export const resetPasswordSchema = z
  .object({
    token: resetTokenSchema,
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(72),
    confirmPassword: z.string().max(72),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden",
  });
