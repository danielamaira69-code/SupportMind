// Tipos de intento que cuenta el limitador. Coincide con el enum de Prisma.
export const AUTH_ATTEMPT_KINDS = ["LOGIN", "PASSWORD_RESET"] as const;
export type AuthAttemptKind = (typeof AUTH_ATTEMPT_KINDS)[number];
