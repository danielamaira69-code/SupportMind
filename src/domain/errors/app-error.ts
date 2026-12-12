export class AppError extends Error {}

export class EmailAlreadyInUseError extends AppError {
  constructor() {
    super("El correo ya está registrado");
  }
}

// El usuario está autenticado pero su rol no le permite la acción.
export class ForbiddenError extends AppError {
  constructor() {
    super("No tienes permiso para realizar esta acción");
  }
}

// No existe, O existe pero el usuario no debe saberlo (ver get-request.ts).
export class NotFoundError extends AppError {
  constructor() {
    super("Recurso no encontrado");
  }
}