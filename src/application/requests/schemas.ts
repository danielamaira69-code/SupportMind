import { z } from "zod";
import { PRIORITIES, REQUEST_STATUSES } from "@/domain/enums/request";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "@/domain/entities/pagination";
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

// Editar usa las mismas reglas que crear: un solo lugar define los límites.
export const editRequestSchema = createRequestSchema;

// Valoración de satisfacción: entero de 1 a 5. "coerce" convierte el texto
// que llega del formulario ("4") en número.
export const rateSatisfactionSchema = z.object({
  score: z.coerce
    .number()
    .int("La valoración debe ser un número entero")
    .min(1, "La valoración mínima es 1")
    .max(5, "La valoración máxima es 5"),
});

// Todos los campos son opcionales: solo se envía lo que se quiere cambiar.
// assignedAgentId: null = "dejar sin asignar"; ausente = "no tocar".
export const changeRequestSchema = z.object({
  status: z.enum(REQUEST_STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  assignedAgentId: z.uuid().nullable().optional(),
});

// Un comentario: texto obligatorio y visibilidad (pública por defecto).
export const addCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Escribe un comentario")
    .max(2000, "El comentario no puede superar 2000 caracteres"),
  visibility: z.enum(["PUBLIC", "INTERNAL"]).default("PUBLIC"),
});

// Parámetros del listado, tal como llegan de la URL (?status=...&page=2).
// Todo valor inválido cae en su valor por defecto: la URL es editable por
// cualquiera y nunca debe provocar un error.
export const listRequestsSchema = z.object({
  status: z.enum(REQUEST_STATUSES).optional().catch(undefined),
  priority: z.enum(PRIORITIES).optional().catch(undefined),
  // Texto libre con límite de 100. Vacío o ausente = sin búsqueda.
  search: z
    .string()
    .trim()
    .max(100)
    .catch("")
    .transform((value) => value || undefined),
  // "coerce" convierte el texto de la URL en número.
  page: z.coerce.number().int().min(1).catch(1),
  // El tope MAX_PAGE_SIZE evita que alguien pida miles de filas.
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).catch(DEFAULT_PAGE_SIZE),
});