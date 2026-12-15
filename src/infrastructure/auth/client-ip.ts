// IP del cliente a partir de las cabeceras. Detrás de un proxy de confianza
// X-Forwarded-For la trae; si no hay cabecera se usa un valor fijo.
// Riesgo aceptado: sin proxy delante, esa cabecera la puede falsear el cliente
// (el límite por correo sigue protegiendo cada cuenta).
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || headers.get("x-real-ip")?.trim() || "unknown";
  return ip.slice(0, 64);
}
