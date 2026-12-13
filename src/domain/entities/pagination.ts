// Tamaño de página por defecto y tope máximo.
// El tope existe por seguridad: si la página pudiera pedir 100000 filas
// desde la URL, alguien podría sobrecargar la base de datos.
export const DEFAULT_PAGE_SIZE = 10; // TEMPORAL para probar; volver a 10
export const MAX_PAGE_SIZE = 50;

// Qué página se pide. page empieza en 1 (como lo ve una persona).
export interface PageParams {
  page: number;
  pageSize: number;
}

// Lo que devuelve cualquier listado paginado.
export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Cuántas páginas hay. Math.max(1, ...) hace que una lista vacía se
// muestre como "página 1 de 1" y no como "página 1 de 0".
export function totalPagesFor(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

// Cuántas filas hay que saltarse para llegar a la página pedida.
export function offsetFor({ page, pageSize }: PageParams): number {
  return (page - 1) * pageSize;
}