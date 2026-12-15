import type { OutgoingEmail } from "@/domain/ports/mailer";
import { RESET_TOKEN_TTL_MS } from "@/domain/rules/auth-throttle";

// Escapa texto del usuario antes de meterlo en HTML (el nombre es dato libre).
function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildPasswordResetEmail(input: {
  to: string;
  name: string;
  resetUrl: string;
}): OutgoingEmail {
  const minutes = Math.round(RESET_TOKEN_TTL_MS / 60_000);
  const text =
    `Hola ${input.name},\n\n` +
    `Recibimos una solicitud para restablecer tu contraseña de SupportMind.\n` +
    `Abre este enlace (vence en ${minutes} minutos y solo sirve una vez):\n\n` +
    `${input.resetUrl}\n\n` +
    `Si no fuiste tú, ignora este correo: tu contraseña no cambiará.`;

  const html =
    `<p>Hola ${escapeHtml(input.name)},</p>` +
    `<p>Recibimos una solicitud para restablecer tu contraseña de SupportMind.</p>` +
    `<p><a href="${escapeHtml(input.resetUrl)}">Restablecer mi contraseña</a></p>` +
    `<p>El enlace vence en ${minutes} minutos y solo sirve una vez.</p>` +
    `<p>Si no fuiste tú, ignora este correo: tu contraseña no cambiará.</p>`;

  return { to: input.to, subject: "Restablece tu contraseña de SupportMind", text, html };
}
