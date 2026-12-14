// Los modelos a veces envuelven el JSON en un bloque de código (```json ... ```)
// o añaden una frase antes o después. Esta función rescata el objeto JSON:
// toma desde la primera "{" hasta la última "}" y lo interpreta.
//
// Lanza un error si no hay JSON válido; el orquestador lo trata como
// "respuesta inválida" y prueba con el siguiente proveedor.
export function extractJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error("La respuesta no contiene un objeto JSON");
  }
  return JSON.parse(text.slice(start, end + 1));
}
