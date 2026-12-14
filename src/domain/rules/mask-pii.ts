// Enmascara datos personales ANTES de enviar texto a un proveedor de IA.
// El modelo no necesita saber el correo ni el teléfono para clasificar
// una solicitud, así que no se los damos.

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;

// 7 a 15 dígitos, con espacios, puntos, guiones o paréntesis entre ellos.
// Prefiere enmascarar de más (por ejemplo un número de pedido largo) que
// dejar pasar un teléfono.
const PHONE = /\+?\d(?:[\s().-]?\d){6,14}/g;

export function maskPii(text: string): string {
  return text.replace(EMAIL, "[correo]").replace(PHONE, "[teléfono]");
}
