export class AppError extends Error {}

export class EmailAlreadyInUseError extends AppError {
  constructor() {
    super("El correo ya está registrado");
  }
}