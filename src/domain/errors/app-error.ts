export class AppError extends Error {}

export class EmailAlreadyInUseError extends AppError {
  constructor() {
    super("El correo ya está registrado");
  }
}

export class ForbiddenError extends AppError {
  constructor() {
    super("No tienes permiso para realizar esta acción");
  }
}

export class NotFoundError extends AppError {
  constructor() {
    super("Recurso no encontrado");
  }
}

// El flujo de estados no permite ese salto (ej. Nueva -> Cerrada).
export class InvalidTransitionError extends AppError {
  constructor() {
    super("Ese cambio de estado no está permitido desde el estado actual");
  }
}

// Ningún proveedor de IA pudo dar una respuesta válida.
// "details" guarda qué falló en cada uno (para los registros del worker).
export class AiUnavailableError extends AppError {
  constructor(readonly details: string[]) {
    super("El servicio de IA no está disponible en este momento");
  }
}

// El agente elegido no existe, está inactivo o no es agente.
export class InvalidAssignmentError extends AppError {
  constructor() {
    super("El agente seleccionado no es válido");
  }
}

// El enlace de recuperación no existe, ya se usó o venció. Es el mismo error
// en los tres casos para no dar pistas.
export class InvalidResetTokenError extends AppError {
  constructor() {
    super("El enlace no es válido o ya venció");
  }
}
