import { z } from "zod";

// 1. ESQUEMA
// Describe cómo debe ser cada variable. Zod usará este "molde"
// para validar los valores reales de process.env.
const envSchema = z.object({
  // enum: solo acepta uno de estos tres textos. default: si falta, usa "development".
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  // .url() exige formato de URL válido (ej. http://localhost:3000).
  APP_URL: z.string().url(),

  // min(1) rechaza texto vacío; el segundo argumento es el mensaje de error.
  DATABASE_URL: z.string().min(1, "DATABASE_URL es obligatoria"),

  // Exigir 32+ caracteres evita secretos débiles o puestos "de relleno".
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET debe tener al menos 32 caracteres"),

  SMTP_HOST: z.string().min(1),
  // Las variables de entorno SIEMPRE llegan como texto ("1025").
  // z.coerce.number() lo convierte a número; int().positive() exige entero > 0.
  SMTP_PORT: z.coerce.number().int().positive(),
  EMAIL_FROM: z.string().min(1),
  // Solo para un SMTP real (Mailpit local no los necesita). Vacío = sin autenticación.
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),

  // IA: las claves son opcionales a propósito. Cada proveedor solo se activa
  // si tiene clave; sin ninguna, la app funciona y el análisis queda como
  // "falló / reintentar". Una variable vacía (GEMINI_API_KEY=) cuenta como
  // ausente: el contenedor la ignora.
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(20000),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().optional(),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().optional(),
  // Orden de los proveedores separado por comas; el primero es el principal.
  // Vacío = "gemini,groq". Para priorizar la velocidad: "groq,gemini".
  AI_PROVIDER_ORDER: z.string().optional(),
});

// 2. TIPO DERIVADO 
// TypeScript deduce el tipo a partir del esquema. Así hay UNA sola fuente de
// verdad: si cambias el esquema, el tipo se actualiza solo.
export type Env = z.infer<typeof envSchema>;

// 3. CACHÉ
// Validar una vez y reutilizar el resultado, en lugar de repetirlo en cada llamada.
let cachedEnv: Env | undefined;

/**
 * Devuelve las variables de entorno ya validadas y tipadas.
 * Solo usar en código de SERVIDOR: nunca en componentes de cliente,
 * porque expondría credenciales al navegador.
 */
export function getEnv(): Env {
  // Si ya validamos antes, devolvemos el resultado guardado.
  if (cachedEnv) return cachedEnv;

  // safeParse NO lanza excepción: devuelve { success, data | error }.
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    // Convertimos cada fallo en una línea legible: "- VARIABLE: mensaje".
    const details = parsed.error.issues
      .map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    // Fallar de forma temprana y clara es mejor que descubrir una
    // variable ausente en medio de una petición de un usuario.
    throw new Error(`Variables de entorno inválidas:\n${details}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}