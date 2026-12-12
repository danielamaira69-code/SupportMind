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

// El agente elegido no existe, está inactivo o no es agente.
export class InvalidAssignmentError extends AppError {
  constructor() {
    super("El agente seleccionado no es válido");
  }
}