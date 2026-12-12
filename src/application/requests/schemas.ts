import { z } from "zod";
import { PRIORITIES, REQUEST_STATUSES } from "@/domain/enums/request";

export const createRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "El título debe tener al menos 5 caracteres")
    .max(120, "El título no puede superar 120 caracteres"),
  description: z
    .string()
    .trim()
    .min(10, "La descripción debe tener al menos 10 caracteres")
    .max(5000, "La descripción no puede superar 5000 caracteres"),
});

// Todos los campos son opcionales: solo se envía lo que se quiere cambiar.
// assignedAgentId: null = "dejar sin asignar"; ausente = "no tocar".
export const changeRequestSchema = z.object({
  status: z.enum(REQUEST_STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  assignedAgentId: z.uuid().nullable().optional(),
});